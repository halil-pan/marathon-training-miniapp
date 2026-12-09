#!/usr/bin/env node
/**
 * 仓库自检：把「工程约定」变成可以跑的命令，避免只在文档里写规矩。
 *
 * 检查项：
 * 1. 关键配置文件存在且是合法 JSON
 * 2. app.json 仍启用 Skyline + glass-easel + 按需注入
 * 3. project.config.json 使用占位 AppID、TypeScript 编译插件、基础库版本
 * 4. 每个页面都有 ts / json / wxml / wxss 四个文件
 * 5. 没有提交 project.private.config.json
 * 6. WXSS 里没有 Skyline 明确不支持的写法（inline-block / 通配选择器 / 渐变 / fixed）
 */

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const problems = [];

function fail(message) {
  problems.push(message);
}

function readJson(relPath) {
  const full = join(root, relPath);
  if (!existsSync(full)) {
    fail(`缺少文件：${relPath}`);
    return null;
  }
  try {
    return JSON.parse(readFileSync(full, 'utf8'));
  } catch (error) {
    fail(`${relPath} 不是合法 JSON：${error.message}`);
    return null;
  }
}

function walk(dir, extension, results = []) {
  if (!existsSync(dir)) {
    return results;
  }
  readdirSync(dir).forEach((entry) => {
    const full = join(dir, entry);
    const info = statSync(full);
    if (info.isDirectory()) {
      walk(full, extension, results);
    } else if (entry.endsWith(extension)) {
      results.push(full);
    }
  });
  return results;
}

// 1 + 2. app.json
const app = readJson('miniprogram/app.json');
if (app) {
  if (app.renderer !== 'skyline') {
    fail('app.json 未启用 Skyline：renderer 应为 "skyline"');
  }
  if (app.componentFramework !== 'glass-easel') {
    fail('app.json 未启用 glass-easel：componentFramework 应为 "glass-easel"');
  }
  if (app.lazyCodeLoading !== 'requiredComponents') {
    fail('app.json 未开启按需注入：lazyCodeLoading 应为 "requiredComponents"');
  }
  if (!app.rendererOptions || !app.rendererOptions.skyline) {
    fail('app.json 缺少 rendererOptions.skyline');
  }
  if (app.window && app.window.navigationStyle !== 'custom') {
    fail('Skyline 不支持原生导航栏，window.navigationStyle 应为 "custom"');
  }
  if (!Array.isArray(app.pages) || app.pages.length < 4) {
    fail('app.json pages 至少应包含 4 个页面');
  }

  const pages = Array.isArray(app.pages) ? app.pages : [];
  pages.forEach((page) => {
    ['ts', 'json', 'wxml', 'wxss'].forEach((ext) => {
      const file = `miniprogram/${page}.${ext}`;
      if (!existsSync(join(root, file))) {
        fail(`页面 ${page} 缺少 ${file}`);
      }
    });
  });

  const tabPages = app.tabBar && Array.isArray(app.tabBar.list) ? app.tabBar.list.map((item) => item.pagePath) : [];
  tabPages.forEach((page) => {
    if (!pages.includes(page)) {
      fail(`tabBar 页面 ${page} 不在 app.json pages 里`);
    }
  });
}

// 3. project.config.json
const project = readJson('project.config.json');
if (project) {
  if (!project.appid) {
    fail('project.config.json 缺少 appid（占位也应有 touristappid）');
  } else if (!/^(touristappid|wx[0-9a-zA-Z]{16})$/.test(project.appid)) {
    fail('project.config.json 的 appid 既不是占位值也不是合法 AppID');
  }
  if (project.miniprogramRoot !== 'miniprogram/') {
    fail('project.config.json miniprogramRoot 应为 "miniprogram/"');
  }
  const plugins = project.setting && project.setting.useCompilerPlugins;
  if (!Array.isArray(plugins) || !plugins.includes('typescript')) {
    fail('project.config.json 未启用内置 TypeScript 编译插件');
  }
  if (!project.libVersion) {
    fail('project.config.json 缺少 libVersion');
  }
  if (!project.setting || project.setting.skylineRenderEnable !== true) {
    fail('project.config.json 未开启 skylineRenderEnable');
  }
}

// 5. 私有配置不能入库
try {
  const tracked = execFileSync('git', ['ls-files', '--error-unmatch', 'project.private.config.json'], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  if (String(tracked).trim()) {
    fail('project.private.config.json 不应被提交');
  }
} catch {
  // 未被追踪，符合预期
}

// 4. 必需文档
['README.md', 'docs/training-science.md', 'docs/engineering.md', 'docs/product.md'].forEach((file) => {
  if (!existsSync(join(root, file))) {
    fail(`缺少文档：${file}`);
  }
});

// 6. Skyline WXSS 约束
const forbidden = [
  { pattern: /display\s*:\s*inline-block/, reason: 'Skyline 不支持 inline-block' },
  { pattern: /^\s*\*\s*\{/m, reason: 'Skyline 不支持通配选择器 *' },
  { pattern: /background-image\s*:\s*[^;]*gradient/, reason: 'Skyline background-image 不支持渐变' },
  { pattern: /background\s*:\s*[^;]*gradient/, reason: 'Skyline 不支持背景渐变' },
  { pattern: /position\s*:\s*(fixed|sticky)/, reason: 'Skyline 下 fixed/sticky 行为受限，改用 flex 或 sticky-header' },
];

walk(join(root, 'miniprogram'), '.wxss').forEach((file) => {
  const content = readFileSync(file, 'utf8');
  forbidden.forEach(({ pattern, reason }) => {
    if (pattern.test(content)) {
      fail(`${relative(root, file)}：${reason}`);
    }
  });
});

// 7. WXML 结构自检（Skyline 下错误更难定位，所以在命令行先兜一层）
function validateWxml(file) {
  const rel = relative(root, file);
  const raw = readFileSync(file, 'utf8');
  const src = raw.replace(/<!--[\s\S]*?-->/g, '');

  const tagPattern = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g;
  const stack = [];
  let match;
  let cursor = 0;

  while ((match = tagPattern.exec(src)) !== null) {
    // Skyline 只渲染 <text> 内的文本：检查两个标签之间的裸文本
    const gap = src.slice(cursor, match.index);
    if (gap.trim() && !stack.includes('text')) {
      fail(`${rel}：<text> 之外出现裸文本「${gap.trim().slice(0, 24)}」，Skyline 下不会渲染`);
    }
    cursor = tagPattern.lastIndex;

    const closing = match[1] === '/';
    const name = match[2];
    const attrs = match[3] || '';
    const selfClosing = match[4] === '/';

    if (closing) {
      const open = stack.pop();
      if (open !== name) {
        fail(`${rel}：标签不匹配，期望 </${open || '?'}> 但遇到 </${name}>`);
        return;
      }
      continue;
    }
    if (selfClosing) {
      continue;
    }
    stack.push(name);
    if (name === 'scroll-view' && !/\btype=/.test(attrs)) {
      fail(`${rel}：<scroll-view> 必须显式指定 type（Skyline 要求）`);
    }
    if (/\bwx:for=/.test(attrs) && !/\bwx:key=/.test(attrs)) {
      fail(`${rel}：wx:for 缺少 wx:key，Skyline 下会退化为全量重建`);
    }
  }

  const tail = src.slice(cursor);
  if (tail.trim() && !stack.includes('text')) {
    fail(`${rel}：文件末尾出现裸文本「${tail.trim().slice(0, 24)}」`);
  }
  if (stack.length > 0) {
    fail(`${rel}：以下标签没有闭合：${stack.join(', ')}`);
  }

  // 事件绑定的处理函数必须在同名页面/组件 ts 里存在
  const scriptPath = file.replace(/\.wxml$/, '.ts');
  if (existsSync(scriptPath)) {
    const script = readFileSync(scriptPath, 'utf8');
    const handlerPattern = /\b(?:bind|catch)[a-z-]*="([^"{}]+)"/g;
    let handler;
    while ((handler = handlerPattern.exec(src)) !== null) {
      const name = handler[1].trim();
      if (!name) {
        continue;
      }
      const declared = new RegExp(`(^|[\\s,{])${name}\\s*[(:]`, 'm').test(script);
      if (!declared) {
        fail(`${rel}：事件处理函数 ${name} 在 ${relative(root, scriptPath)} 里找不到`);
      }
    }
  }
}

walk(join(root, 'miniprogram'), '.wxml').forEach(validateWxml);

// 8. 页面 JSON
walk(join(root, 'miniprogram'), '.json').forEach((file) => {
  try {
    JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    fail(`${relative(root, file)} 不是合法 JSON：${error.message}`);
  }
});

if (problems.length > 0) {
  console.error('仓库自检未通过：');
  problems.forEach((problem) => console.error(` - ${problem}`));
  process.exit(1);
}

console.log('仓库自检通过：工程配置、页面文件、Skyline 约束均符合约定。');
