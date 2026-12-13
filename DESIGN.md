---
version: alpha
name: Выставочный дневник Винзавода
description: Одноколоночный дневник со светлыми поверхностями и красным акцентом.
colors:
  primary: "#BE1E2D"
  primary-hover: "#A31825"
  primary-active: "#891522"
  on-primary: "#FFFFFF"
  neutral: "#F2F2F2"
  surface: "#FFFFFF"
  on-surface: "#222222"
  muted: "#5C5C5C"
  divider: "#D6D6D6"
  control-border: "#767676"
  error: "#9A1826"
  error-surface: "#FFF1F2"
typography:
  heading:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1.15
  heading-mobile:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.4
  metadata:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.4
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
rounded:
  square: 0px
  control: 4px
components:
  header:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.control}"
    height: 44px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-primary-active:
    backgroundColor: "{colors.primary-active}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.control}"
    height: 44px
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.control}"
  list-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.square}"
    padding: "{spacing.md}"
  alert-error:
    backgroundColor: "{colors.error-surface}"
    textColor: "{colors.error}"
    rounded: "{rounded.control}"
    padding: "{spacing.md}"
---

## Overview

Личный дневник для посетителя галерей. Красный акцент и строгая геометрия отсылают к Винзаводу. На каждом экране внимание сосредоточено на текущем действии или сохранённой записи.

## Colors

Красная шапка и белая рабочая поверхность на светло-сером фоне. Основные действия выделены красной заливкой и белым текстом. Подписи и метаданные оформлены тёмно-серым. Ошибка обозначается текстом в светло-красном блоке.

## Typography

Жирный заголовок экрана. В заголовках и кнопках используется обычный регистр. Названия выставок переносятся на несколько строк. Межстрочный интервал в тексте ответов составляет 1,5.

## Layout

Экраны дневника и входа расположены в одной колонке шириной до 42rem. Боковые поля составляют 16px на телефоне и 24px на широком экране. Подпись находится в 8px от поля, между полями 16px, между крупными блоками 24–32px. Кнопки могут переноситься на новую строку.

## Elevation & Depth

Иерархия строится на белых поверхностях, тонких разделителях и отступах. Лёгкая тень допустима у раскрытого списка галерей.

## Shapes

Прямые углы у крупных поверхностей и строк списка. Скругление 4px у кнопок, полей и блока ошибки.

## Components

- В красной шапке слева расположен официальный логотип Винзавода, рядом белое текстовое название «Выставочный дневник Винзавода». SVG хранится локально. [Источник логотипа](https://winzavod.ru/bitrix/templates/winzavod/image/logo.svg)
- Gravity UI Button используется для основных действий, стрелок назад и отмены. Вторичные кнопки контурные. У кнопок одинаковые верхний и нижний отступы. Строки посещений и выставок занимают ширину колонки. Текст выровнен по левому краю. Названия выставок в списке набраны размером 18px, названия площадок — 16px.
- В дневнике между посещениями стоят тонкие горизонтальные разделители. Главная строка — название первой выставки, ниже видны галерея и дата. При наличии других выставок их количество указано отдельной строкой. Красная стрелка справа обозначает переход к посещению.
- TextInput, TextArea и Select используют одинаковое оформление рамки. Подписи расположены над полями. Красные звёздочки остаются рядом с подписями. При выборе «Другое» поле площадки появляется под списком.
- Дата использует нативный календарь браузера в общей стилистике полей.
- Галерея расположена перед названием выставки. Под полем названия подсказки отображаются контурными кнопками с названием и датами. Поле остаётся доступным для ручного ввода.
- Alert показывает текущий текст ошибки. У интерактивных элементов виден клавиатурный фокус.
- На экране входа Gravity UI TextInput принимает email, а основная кнопка запрашивает ссылку. После отправки на том же экране показаны адрес и действия для повторной отправки или смены адреса.
- На экране чтения рядом со стрелкой назад расположена контурная кнопка «Удалить запись» в цвете опасного действия Gravity UI. Перед удалением браузер запрашивает подтверждение.

## Do's and Don'ts

- Использовать красную заливку для основного действия экрана.
- Соблюдать контраст WCAG AA. Показывать обязательность звёздочкой, а ошибки обозначать текстом.
- Исключить текст поверх фотографий, крупные тени и декоративные бейджи.
- Оставить слайдер, каталог с фильтрами, покупку билетов, поиск и плавающие виджеты за пределами дневника.
- Сохранить тексты, порядок полей, навигацию и данные по PRD.
