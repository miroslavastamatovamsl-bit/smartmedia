# 🏙️ sMartMedia — Платформа за външна реклама (Mart Media)

sMartMedia е съвременна уеб платформа за управление, мониторинг и автоматизирано калкулиране на оферти за мрежа от билборд съоръжения (Пиза, Скролери, Мегабордове, Ситилайт).

[![GitHub Pages](https://img.shields.io/badge/Live-Demo-brightgreen)](https://miroslavastamatovamsl-bit.github.io/smartmedia/)

## 🌟 Основни функционалности

- 🗺️ Интерактивна карта & Каталог: Преглед на всички съоръжения с Leaflet карта, филтриране по статус (свободен/зает) и технически характеристики.
- 📜 Конструктор на оферти (QuoteBuilder): Автоматично изчисление на оферти с наем (по ротации), широкоформатен печат (винил), монтаж и графичен дизайн с включена отстъпка, ДДС и контакти на Mart Media.
- 👷 Сервизен дневник & Нареждания: Следене на състоянието (отлично, нужда от ремонт, повредено) и отчитане на извършените сервизни дейности от техниците.
- 📊 Табло & KPI Анализи: Следене на процента заетост, месечните приходи и предстоящите изтичащи наеми.

## 🛠️ Технологичен стак

- Frontend: React 18, TypeScript, Vite
- Карти: Leaflet
- Backend & Database: Supabase (PostgreSQL, Realtime, Auth)
- Hosting & Deploy: GitHub Pages (gh-pages)

## 🚀 Стартиране и поддръжка през Termux (Android)

Локален разработващ сървър:
  cd ~/smartmedia
  npx vite --host

Компилиране и нов деплой към GitHub Pages:
  cd ~/smartmedia
  npm run build && npx gh-pages -d dist

---
© 2026 Mart Media Outdoor Advertising. Всички права запазени.
