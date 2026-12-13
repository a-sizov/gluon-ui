# Gluon UI

Web Components для [Gluon 1.3](https://www.figma.com/design/2r0G6Vh93B5iNHfgkTtdbO/GLUON-1.3-UI?node-id=1313-10089). TypeScript, Lit и Storybook. Компоненты работают в браузере без приложения на React и без запущенного Storybook.

## Запуск

Нужны Node.js 22.12+ и npm.

```sh
npm ci
npm run storybook
```

Откройте http://localhost:6006. В **Gluon → Playground → Compressor** собраны Compression, Meter и Out. Переключатель в панели Storybook меняет тему для всех примеров. Кнопки в шапке примера меняют режим, яркость и сбрасывают параметры. Панель Controls связана с ручками в обе стороны.

Демо показывает статическую оценку gain reduction по входному уровню, порогу, ratio и range. В примере нет аудиодвижка. Attack, Release и Stereo передают значения без моделирования обработки. Диапазоны параметров демонстрационные.

## Подключение без Storybook

```sh
npm run build
npm run example
```

Откройте http://localhost:4173/example/. [Пример на HTML](example/index.html) использует только файлы из `dist/`. Скопируйте эту папку в приложение вместе с лицензиями. Сборка включает шрифты Roboto и Kode Mono и работает без CDN. При сборке через npm можно установить локальный архив, созданный командой `npm pack`.

```html
<link rel="stylesheet" href="./dist/gluon-ui.css">
<div data-gluon="classic-dark">
  <gl-knob label="Out Vol" bipolar min="-12" max="12" value="0" step="0.1" unit=" dB"></gl-knob>
</div>
<script type="module">
  import './dist/gluon-ui.js'
  const knob = document.querySelector('gl-knob')
  knob.addEventListener('input', ({detail}) => console.log(detail.value))
  knob.value = -3
</script>
```

Записывайте параметры от хоста в свойства элементов. Программные изменения не генерируют повторных событий. Пользовательские события всплывают и пересекают границу Shadow DOM. Значения приходят в `event.detail`.

| Элемент | Параметры | Событие |
| --- | --- | --- |
| `gl-knob` | `label, value, min, max, unit, step, reset, bipolar, ticks, disabled` | `input` → `{value}` |
| `gl-out` | `stereo, mix, volume, bypassed` | `input` → `{stereo, mix, volume, bypassed}` |
| `gl-checkbox` | `label, checked, disabled` | `change` → `{checked}` |
| `gl-selector` | `options` (массив строк), `label, value, vertical, disabled` | `change` → `{value}` |
| `gl-button` | `icon, label, active, compact, disabled, hint` | `click` |
| `gl-icon` | `name` из `iconNames` | — |
| `gl-logo` | цвета наследуются от темы | — |
| `gl-meter` | `input, output` от 0 до 100, `labels`, ширина через CSS | — |
| `gl-gauge` | `reduction, range` в дБ, положительная величина ослабления | — |

**Out.** Питание управляет байпасом. При отключении значения сохраняются. Чтобы возобновить обработку, включите Out.

**Кноб.** Тяните вверх или вниз. Shift при перетаскивании даёт десятикратную точность. Стрелки меняют значение на один шаг, Shift со стрелками на десять. Home и End переходят к границам. Двойной щелчок или Enter возвращает `reset`. Для биполярного режима задайте `min < 0 < max` и `bipolar`. [Ноль находится на 12 часах](https://www.figma.com/design/2r0G6Vh93B5iNHfgkTtdbO/GLUON-1.3-UI?node-id=382-9079). Положительная дуга направлена по часовой стрелке. В обычном режиме с 3 или 4 делениями ход составляет 180°, в остальных случаях 270°.

## Темы и исходники

Атрибут `data-gluon` задаётся на контейнере. Доступны `classic-dark`, `classic-light`, `vintage-dark`, `vintage-light`. По умолчанию используется Classic Dark. В **Foundations → Library → Themes** видны все четыре темы.

- [tokens.json](tokens.json) содержит снимок Figma Variables с разрешёнными значениями. После правок выполните `npm run tokens`. Генератор обновляет `src/themes.css`.
- [assets](assets) содержит по 20 иконок на режим и силуэты Vintage. Основной цвет SVG задаётся через `currentColor`.
- [src/geometry.ts](src/geometry.ts) содержит расчёт угла и дуги без DOM.
- [stories](stories) содержит сценарии Storybook. Готовая библиотека не импортирует их.

## Проверка

```sh
npm test
npm run build
npm run build:storybook
npm run test:browser
```

Для последней команды нужен Chromium. При нестандартном пути укажите `CHROMIUM=/path/to/chromium`. Тест использует локальную статическую сборку Storybook и проверяет темы, клавиатуру, перетаскивание, размеры индикаторов, селектор и байпас.
