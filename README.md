# Gluon UI

Web Components для [Gluon 1.3](https://www.figma.com/design/2r0G6Vh93B5iNHfgkTtdbO/GLUON-1.3-UI?node-id=1313-10089). TypeScript, Lit и Storybook. Компоненты работают в браузере без приложения на React и без запущенного Storybook.

## Запуск

Нужны Node.js 22.12+ и npm.

```sh
npm ci
npm run storybook
```

Откройте http://localhost:6006 и выберите **Gluon → Screens → Compressor**. Внутри экрана работают все переходы. Для прямого входа в любой из пяти экранов выберите его в боковом меню Storybook. Каждый такой вход начинает отдельную сессию. Панель Controls доступна в примерах отдельных компонентов.

| Экран | Как открыть | Что можно проверить |
| --- | --- | --- |
| [Compressor](https://www.figma.com/design/2r0G6Vh93B5iNHfgkTtdbO/GLUON-1.3-UI?node-id=1313-10089) | Стартовый экран | Ext in, Compression, Meter, Clip, Out, переключение Vintage mode, сравнение A/B, Undo/Redo, Copy/Paste |
| [Presets](https://www.figma.com/design/2r0G6Vh93B5iNHfgkTtdbO/GLUON-1.3-UI?node-id=1313-10563) | Кнопка с названием пресета | Выбор, сохранение своего пресета и настроек по умолчанию в localStorage |
| [Oversampling](https://www.figma.com/design/2r0G6Vh93B5iNHfgkTtdbO/GLUON-1.3-UI?node-id=1313-10650) | Множитель рядом с Gluon map | Online и Offline от 1x до 16x, общие с Settings |
| [Gluon Map](https://www.figma.com/design/2r0G6Vh93B5iNHfgkTtdbO/GLUON-1.3-UI?node-id=1313-11444) | Gluon map | CURRENT связан с основным экраном. Тяните число вверх или вниз в нужной строке. Двойной щелчок открывает ввод. Стрелки сверху меняют сразу четыре строки |
| [Settings](https://www.figma.com/design/2r0G6Vh93B5iNHfgkTtdbO/GLUON-1.3-UI?node-id=1313-11677) | Правая кнопка в шапке | Тема, масштаб, оверсэмплинг, чекбокс и копирование информации. Закрытие возвращает в Gluon Map |

Меню закрываются по Escape или клику снаружи. В настройках также работает крестик. Весь интерфейс использует сетку 820 × 520 и вписывается в узкий контейнер. В режиме 1x у In/Out в таблице две полосы по 54 × 6.

Это интерактивный прототип. Аудиообработка, анализ Learn, прослушивание Delta, связь с инстансами в DAW и сервис обновлений не подключены. Стрелка Meter и число Gain reduction показывают значение свойства `gl-compressor.gainReduction` в дБ. Без входных данных оба показания равны нулю. Изменение Threshold на них не влияет. Значения пресетов и диапазоны демонстрационные. Кнопка Check now показывает локальное уведомление и ничего не отправляет.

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

Весь интерфейс можно встроить одним элементом. Для входа в конкретный экран задайте `screen` со значением `compressor`, `presets`, `oversampling`, `map` или `settings`. Событие `screen-change` сообщает о переходе, `theme-change` о смене темы, `parameters-change` передаёт текущие параметры. Отдельный [пример Out](example/output.html) показывает обработку событий этого блока.

```html
<gl-compressor data-gluon="classic-dark" screen="compressor"></gl-compressor>
```

Записывайте параметры от хоста в свойства элементов. Программные изменения не генерируют повторных событий. Пользовательские события всплывают и пересекают границу Shadow DOM. Значения приходят в `event.detail`.

| Элемент | Параметры | Событие |
| --- | --- | --- |
| `gl-knob` | `label, value, min, max, unit, step, reset, bipolar, ticks, disabled` | `input` → `{value}` |
| `gl-map-value` | `label, readout, value, min, max, step, values, aliases, disabled` | `input` → `{value}` |
| `gl-out` | `stereo, mix, volume, bypassed` | `input` → `{stereo, mix, volume, bypassed}` |
| `gl-checkbox` | `label, checked, disabled` | `change` → `{checked}` |
| `gl-selector` | `options` (массив строк), `label, value, vertical, disabled` | `change` → `{value}` |
| `gl-button` | `icon, label, active, compact, disabled, hint, progress` | `click` |
| `gl-icon` | `name` из `iconNames` | — |
| `gl-logo` | цвета наследуются от темы | — |
| `gl-meter` | `input, output` от 0 до 100, `labels`, ширина через CSS | — |
| `gl-gauge` | `reduction` — ослабление в дБ, `range` — шкала 12, 20 или 40 дБ, `compressionRange` — предел ослабления (для Full используйте `FULL_RANGE`) | — |

**Out.** Выключение Out блокирует все секции компрессора и параметры соответствующей строки в Gluon Map. Групповые изменения пропускают эту строку, кроме команд Out. Повторное включение возвращает предыдущие настройки и состояния секций. Learn доступен только при включённых Out и Compression.

**Range.** Поворот по часовой стрелке увеличивает значение от 0 до 40 дБ с шагом 0,1. Следующее положение — Full. Для передачи Full в коде используйте константу `FULL_RANGE` (служебное число `40.1`). Пресеты версии v1 при чтении переносятся в v2, где ноль означает 0 дБ.

**MakeUp Learn.** В [Gluon](https://plugins.nclear.pro/plugins/gluon.html) измерение длится 10 секунд. Плагин сравнивает воспринимаемую громкость входа и смеси после компрессии до клиппера или лимитера. По окончании он один раз устанавливает MakeUp. В примере и Storybook результат 6,3 дБ взят из [иллюстрации nClear](https://plugins.nclear.pro/assets/v3/gl-makeup-learn-dark.webp). Сам компонент без данных хоста оставляет MakeUp без изменений.

Во время замера контур L показывает прогресс. Переход на карту сохраняет ход каждого замера. Повторный клик, байпас или отключение Compression отменяет соответствующий замер. Смена слота A/B, загрузка пресета, вставка, Undo и Redo отменяют замер текущего инстанса.

Для подключения хоста слушайте события `gl-compressor`. Индекс 0 соответствует CURRENT, остальные индексы — строкам Gluon Map.

- `learn-start` передаёт `detail.index` и `detail.duration` в миллисекундах.
- `learn-cancel` передаёт `detail.index` для остановки анализа.
- `learn-finish` запрашивает результат. В обработчике синхронно присвойте `event.detail.makeup` измеренное значение в дБ. Компонент применит его к соответствующей строке. Готовый пример есть в [example/index.html](example/index.html).

**Кноб.** Тяните вверх или вниз. Shift при перетаскивании даёт десятикратную точность. Стрелки меняют значение на один шаг, Shift со стрелками на десять. Home и End переходят к границам. Двойной щелчок по самой ручке или Enter возвращает `reset`. На экране компрессора это исходное значение загруженного пресета в выбранном слоте A/B. Для биполярного режима задайте `min < 0 < max` и `bipolar`. [Ноль находится на 12 часах](https://www.figma.com/design/2r0G6Vh93B5iNHfgkTtdbO/GLUON-1.3-UI?node-id=382-9079). Положительная дуга направлена по часовой стрелке. В обычном режиме с 3 или 4 делениями ход составляет 180°, в остальных случаях 270°.

**Точный ввод.** Дважды щёлкните по подписи над ручкой, значению под ней или числу в Gluon Map. С клавиатуры используйте F2. Введите значение с точкой или запятой и нажмите Enter. Клик снаружи сохраняет значение, Escape отменяет. Ступенчатые ручки выбирают ближайшее допустимое значение. Freq принимает от 0 до 20 000 Гц с шагом 1 Гц. Ноль отображается как `Off`. Для Range можно ввести `Full`, для Release лимитера — `Auto`.

**Clip.** В режимах Hard и Soft доступны кривая и Drive. В Lim появляются собственные Lookahead и Release. Прототип использует демонстрационные значения Lookahead 1, 2 и 5 мс и Release от 1 до 1000 мс с дополнительным положением Auto (код `1001`). У Drive и Range шаг 0,1. Отключение Clip сохраняет форму кривой и параметры.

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

Для последней команды нужен Chromium. При нестандартном пути укажите `CHROMIUM=/path/to/chromium`. Тест проверяет переходы во всех четырёх темах, перетаскивание кнобов, размеры индикаторов, A/B, карту, байпас и сохранение пресетов. Сборка содержит также автономную версию в `storybook-static/app/` с ресурсами в `storybook-static/dist/`.
