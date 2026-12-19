---
title: 用 Material 3 Expressive 重新设计博客
description: 从 token、形状到 spring motion，记录这个博客视觉层的搭建过程。
blog:
  date: 2026-10-28 09:30
  summary: 不 Fork 插件，用 @m3e/web 的 Web Components 与 m3e-theme 的动态取色，把 VitePress 变成 Material 3 Expressive。
  image: /covers/m3e.svg
  imageAlt: 紫、绿、粉三色圆角形状组成的抽象封面
  author: meng
  tags: [Material 3, 设计系统, VitePress]
  category: 设计
  scope: site
  pinned: true
  cover: true
license: CC-BY-4.0
---

# 用 Material 3 Expressive 重新设计博客

Material 3 Expressive 最吸引我的地方，不是“更活泼”，而是它把**注意力**当成一种可以设计的资源。形状、颜色、排版和动效都在回答同一个问题：这个屏幕上，什么最重要？

## 先定主题，再选组件

这个站点不再手写角色色板。`m3e-theme` 直接挂在 `<body>` 下，从 `color` 派生整套 `--md-sys-color-*`，圆角来自 `--md-sys-shape-corner-*`，动效来自 `--md-sys-motion-spring-*`。界面控件也换成 `@m3e/web` 的 Web Components，不再用原生标签模拟按钮和卡片。

```html
<m3e-theme
  color="#6750A4"
  variant="tonal-spot"
  scheme="light"
  motion="expressive"
>
  <m3e-card variant="filled" actionable href="/blog/hello-m3e">
    <span slot="content">用 m3e-card 承载一篇文章</span>
  </m3e-card>
  <m3e-button variant="tonal">
    <m3e-icon slot="icon" name="article"></m3e-icon>
    阅读文章
  </m3e-button>
</m3e-theme>
```

组件自己的表面、文字与状态层交给 m3e；页面只补充布局和动效。

```css
.my-card {
  border-radius: var(--md-sys-shape-corner-medium);
  transition:
    border-radius var(--md-sys-motion-spring-fast-effects),
    transform var(--md-sys-motion-spring-fast-spatial);
}
```

这样做的好处很实际：换种子色只需要改 `m3e-theme` 的 `color`，不用重新生成 token 文件，组件一行都不用改。

为了让首屏、慢网和关闭 JS 的读者也看到完整页面，构建前会用同一组 Material Color Utilities 预计算一份零优先级的兜底色板放进 `<head>`；`m3e-theme` 启动后，运行时色板自然接管，不需要切换类名或再改组件。

## 形状要有层级

M3E 的圆角不是“随便圆一点”。容器和子元素的圆角需要满足：

```text
inner radius = outer radius − padding
```

否则嵌套会看起来不平衡。比如外卡片 28px、内边距 12px，内部元素就不该继续用 28px。

## 动效只留给该动的东西

- 位置、大小、圆角变化 → **spatial spring**，可以有一点回弹。
- 颜色、透明度变化 → **effects spring**，绝不 overshoot。
- 所有动效都尊重 `prefers-reduced-motion`。

按钮按下时从 full 圆角收窄到 8px，就是一个很小的 expressive 细节。

> 表达不是把每样东西都放大，而是让重要的东西被看见。

## 接下来的事

下一篇会聊这个博客的内容管线：GFM、LaTeX、RSS，以及为什么首页文章流要单独用 `createContentLoader`。
