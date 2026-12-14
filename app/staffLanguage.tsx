'use client';
import {createContext,useContext} from 'react';
export type StaffLanguage='en'|'ro'|'ru';
export const StaffLanguageContext=createContext<StaffLanguage>('en');
const dictionary:Record<string,[string,string]>={
  "Home": [
    "Acasă",
    "Главная"
  ],
  "Tools": [
    "Unelte",
    "Инструменты"
  ],
  "My Hours": [
    "Orele mele",
    "Мои часы"
  ],
  "Addresses": [
    "Adrese",
    "Адреса"
  ],
  "Measurements": [
    "Măsurători",
    "Измерения"
  ],
  "Cutting List": [
    "Listă de debitare",
    "Карта раскроя"
  ],
  "Material List": [
    "Listă de materiale",
    "Список материалов"
  ],
  "Van Inspector": [
    "Inspecția autoutilitarei",
    "Осмотр фургона"
  ],
  "Quick Draw": [
    "Desen rapid",
    "Быстрый чертёж"
  ],
  "Quick Drawing": [
    "Desen rapid",
    "Быстрый чертёж"
  ],
  "Quick Drawings": [
    "Desene rapide",
    "Быстрые чертежи"
  ],
  "Joinery Drawings": [
    "Desene de tâmplărie",
    "Столярные чертежи"
  ],
  "Sign out": [
    "Deconectare",
    "Выйти"
  ],
  "CLOUD ACCOUNT": [
    "CONT CLOUD",
    "ОБЛАЧНАЯ УЧЁТНАЯ ЗАПИСЬ"
  ],
  "BESPOKE INTERIORS": [
    "INTERIOARE LA COMANDĂ",
    "ИНТЕРЬЕРЫ НА ЗАКАЗ"
  ],
  "Good morning": [
    "Bună dimineața",
    "Доброе утро"
  ],
  "Good afternoon": [
    "Bună ziua",
    "Добрый день"
  ],
  "Good evening": [
    "Bună seara",
    "Добрый вечер"
  ],
  "Today’s Hours": [
    "Orele de astăzi",
    "Часы за сегодня"
  ],
  "Hours": [
    "Ore",
    "Часы"
  ],
  "Start": [
    "Început",
    "Начало"
  ],
  "Finish": [
    "Sfârșit",
    "Окончание"
  ],
  "Add Entry": [
    "Adaugă înregistrare",
    "Добавить запись"
  ],
  "Quick Tools": [
    "Unelte rapide",
    "Быстрые инструменты"
  ],
  "View all tools": [
    "Vezi toate uneltele",
    "Все инструменты"
  ],
  "Slat Wall Calculator": [
    "Calculator perete cu lamele",
    "Расчёт реечной стены"
  ],
  "Floor Coverage": [
    "Suprafața pardoselii",
    "Площадь пола"
  ],
  "Everything you need,": [
    "Tot ce ai nevoie,",
    "Всё необходимое,"
  ],
  "in one place.": [
    "într-un singur loc.",
    "в одном месте."
  ],
  "The same tools on your phone and desktop.": [
    "Aceleași unelte pe telefon și calculator.",
    "Те же инструменты на телефоне и компьютере."
  ],
  "Location name": [
    "Numele locației",
    "Название места"
  ],
  "Cancel": [
    "Anulează",
    "Отмена"
  ],
  "Saved destinations": [
    "Destinații salvate",
    "Сохранённые адреса"
  ],
  "Go Now": [
    "Navighează",
    "Поехать"
  ],
  "Add": [
    "Adaugă",
    "Добавить"
  ],
  "No addresses saved yet.": [
    "Nu există adrese salvate.",
    "Нет сохранённых адресов."
  ],
  "Slatted wall setting-out": [
    "Trasare perete cu lamele",
    "Разметка реечной стены"
  ],
  "Wall name / location": [
    "Nume perete / locație",
    "Название стены / место"
  ],
  "Number of vertical slats": [
    "Număr de lamele verticale",
    "Количество вертикальных реек"
  ],
  "Slat face width (mm)": [
    "Lățimea lamelei (mm)",
    "Ширина рейки (мм)"
  ],
  "Gap (mm)": [
    "Spațiu (mm)",
    "Зазор (мм)"
  ],
  "Slat depth / thickness (mm)": [
    "Adâncime / grosime lamelă (mm)",
    "Глубина / толщина рейки (мм)"
  ],
  "Include backing board": [
    "Include panou suport",
    "Добавить основание"
  ],
  "Layout cannot fit.": [
    "Configurația nu încape.",
    "Компоновка не помещается."
  ],
  "Download technical drawing (PDF)": [
    "Descarcă desenul tehnic (PDF)",
    "Скачать технический чертёж (PDF)"
  ],
  "Front profile": [
    "Vedere frontală",
    "Вид спереди"
  ],
  "Floor coverage": [
    "Suprafața pardoselii",
    "Площадь пола"
  ],
  "Total area": [
    "Suprafață totală",
    "Общая площадь"
  ],
  "Edging Roll Calculator": [
    "Calculator rolă de cant",
    "Калькулятор рулона кромки"
  ],
  "Estimated metres remaining": [
    "Metri rămași estimați",
    "Примерный остаток в метрах"
  ],
  "Reset": [
    "Resetează",
    "Сбросить"
  ],
  "Measuring guide": [
    "Ghid de măsurare",
    "Руководство по измерению"
  ],
  "Outside diameter": [
    "Diametru exterior",
    "Наружный диаметр"
  ],
  "Inside diameter": [
    "Diametru interior",
    "Внутренний диаметр"
  ],
  "Angle finder": [
    "Calculator unghiuri",
    "Калькулятор углов"
  ],
  "Actual corner angle": [
    "Unghiul real al colțului",
    "Фактический угол"
  ],
  "Diagonal": [
    "Diagonală",
    "Диагональ"
  ],
  "My Working Hours": [
    "Orele mele de lucru",
    "Мои рабочие часы"
  ],
  "Track working hours and individual jobs.": [
    "Urmărește orele de lucru și lucrările individuale.",
    "Учёт рабочего времени и отдельных заданий."
  ],
  "Week of:": [
    "Săptămâna din:",
    "Неделя с:"
  ],
  "‹ Prev": [
    "‹ Anterior",
    "‹ Назад"
  ],
  "This Week": [
    "Săptămâna aceasta",
    "Эта неделя"
  ],
  "Next ›": [
    "Următor ›",
    "Далее ›"
  ],
  "Download PDF": [
    "Descarcă PDF",
    "Скачать PDF"
  ],
  "Daily tasks": [
    "Sarcini zilnice",
    "Ежедневные задачи"
  ],
  "+ Add task": [
    "+ Adaugă sarcină",
    "+ Добавить задачу"
  ],
  "▶ Start": [
    "▶ Pornește",
    "▶ Начать"
  ],
  "■ Stop": [
    "■ Oprește",
    "■ Остановить"
  ],
  "Completed": [
    "Finalizat",
    "Завершено"
  ],
  "Weekly Total": [
    "Total săptămânal",
    "Итого за неделю"
  ],
  "Time Summary": [
    "Rezumat ore",
    "Сводка времени"
  ],
  "Save project": [
    "Salvează proiectul",
    "Сохранить проект"
  ],
  "Print / Save PDF": [
    "Tipărește / Salvează PDF",
    "Печать / Сохранить PDF"
  ],
  "Drawing sheet requirements": [
    "Necesar de plăci din desen",
    "Листы по чертежу"
  ],
  "Custom size": [
    "Dimensiune personalizată",
    "Свой размер"
  ],
  "Cutting list items": [
    "Piese pentru debitare",
    "Детали для раскроя"
  ],
  "Add piece": [
    "Adaugă piesă",
    "Добавить деталь"
  ],
  "Part grain": [
    "Fibra piesei",
    "Направление волокон детали"
  ],
  "No grain": [
    "Fără direcție a fibrei",
    "Без направления волокон"
  ],
  "Along length": [
    "Pe lungime",
    "Вдоль длины"
  ],
  "Along width": [
    "Pe lățime",
    "Вдоль ширины"
  ],
  "Allow rotation": [
    "Permite rotirea",
    "Разрешить поворот"
  ],
  "Edging": [
    "Cant",
    "Кромка"
  ],
  "Remove": [
    "Elimină",
    "Удалить"
  ],
  "Sheet layout": [
    "Aranjare pe placă",
    "Раскладка листа"
  ],
  "Turn 90°": [
    "Rotește 90°",
    "Повернуть на 90°"
  ],
  "Selected piece": [
    "Piesa selectată",
    "Выбранная деталь"
  ],
  "Sheet breakdown": [
    "Detaliere plăci",
    "Разбивка по листам"
  ],
  "Saved cutting lists": [
    "Liste de debitare salvate",
    "Сохранённые карты раскроя"
  ],
  "No saved projects yet.": [
    "Nu există proiecte salvate.",
    "Нет сохранённых проектов."
  ],
  "Project:": [
    "Proiect:",
    "Проект:"
  ],
  "Material": [
    "Material",
    "Материал"
  ],
  "Sheet": [
    "Placă",
    "Лист"
  ],
  "Start corner": [
    "Colț de pornire",
    "Начальный угол"
  ],
  "Sheet grain": [
    "Fibra plăcii",
    "Волокна листа"
  ],
  "Blade kerf": [
    "Lățimea tăieturii",
    "Ширина пропила"
  ],
  "Trim per edge": [
    "Rezervă pe margine",
    "Припуск по краю"
  ],
  "Sheets": [
    "Plăci",
    "Листы"
  ],
  "Pieces": [
    "Piese",
    "Детали"
  ],
  "Parts schedule": [
    "Tabel de piese",
    "Ведомость деталей"
  ],
  "Part": [
    "Piesă",
    "Деталь"
  ],
  "Length (mm)": [
    "Lungime (mm)",
    "Длина (мм)"
  ],
  "Width (mm)": [
    "Lățime (mm)",
    "Ширина (мм)"
  ],
  "Qty": [
    "Cant.",
    "Кол-во"
  ],
  "Piece": [
    "Piesă",
    "Деталь"
  ],
  "Close": [
    "Închide",
    "Закрыть"
  ],
  "Undo": [
    "Anulează ultima acțiune",
    "Отменить"
  ],
  "Redo": [
    "Refă",
    "Повторить"
  ],
  "TOP": [
    "SUS",
    "СВЕРХУ"
  ],
  "FRONT": [
    "FAȚĂ",
    "СПЕРЕДИ"
  ],
  "SIDE": [
    "LATERAL",
    "СБОКУ"
  ],
  "Search projects": [
    "Caută proiecte",
    "Поиск проектов"
  ],
  "Delete": [
    "Șterge",
    "Удалить"
  ],
  "Project name": [
    "Nume proiect",
    "Название проекта"
  ],
  "Start drawing": [
    "Începe desenul",
    "Начать чертёж"
  ],
  "Saved projects": [
    "Proiecte salvate",
    "Сохранённые проекты"
  ],
  "Back to Tools": [
    "Înapoi la unelte",
    "Назад к инструментам"
  ],
  "Transparent walls": [
    "Pereți transparenți",
    "Прозрачные стены"
  ],
  "Show doors / drawers": [
    "Arată uși / sertare",
    "Показать двери / ящики"
  ],
  "Add unit": [
    "Adaugă corp",
    "Добавить шкаф"
  ],
  "Unit type": [
    "Tip corp",
    "Тип шкафа"
  ],
  "Layout": [
    "Configurație",
    "Компоновка"
  ],
  "Standard unit": [
    "Corp standard",
    "Стандартный шкаф"
  ],
  "Custom unit": [
    "Corp personalizat",
    "Нестандартный шкаф"
  ],
  "Doors": [
    "Uși",
    "Двери"
  ],
  "Drawers": [
    "Sertare",
    "Ящики"
  ],
  "Shelves": [
    "Polițe",
    "Полки"
  ],
  "None": [
    "Niciunul",
    "Нет"
  ],
  "Single": [
    "Simplu",
    "Одинарный"
  ],
  "Double": [
    "Dublu",
    "Двойной"
  ],
  "External": [
    "Exterior",
    "Наружный"
  ],
  "Left side": [
    "Partea stângă",
    "Левая сторона"
  ],
  "Right side": [
    "Partea dreaptă",
    "Правая сторона"
  ],
  "Front plinth": [
    "Soclu frontal",
    "Передний цоколь"
  ],
  "Door style": [
    "Stil ușă",
    "Стиль двери"
  ],
  "Flat": [
    "Drept",
    "Плоский"
  ],
  "Framed": [
    "Cu ramă",
    "Рамочный"
  ],
  "Leg height (mm)": [
    "Înălțime picioare (mm)",
    "Высота ножек (мм)"
  ],
  "Shelf positions (mm)": [
    "Poziții polițe (mm)",
    "Положение полок (мм)"
  ],
  "Job notes": [
    "Note lucrare",
    "Примечания к работе"
  ],
  "Edit component": [
    "Editează componenta",
    "Редактировать компонент"
  ],
  "Remove component": [
    "Elimină componenta",
    "Удалить компонент"
  ],
  "Top plan": [
    "Plan de sus",
    "Вид сверху"
  ],
  "3D view": [
    "Vedere 3D",
    "Вид 3D"
  ],
  "Add wall": [
    "Adaugă perete",
    "Добавить стену"
  ],
  "Add floor": [
    "Adaugă pardoseală",
    "Добавить пол"
  ],
  "Show room": [
    "Arată camera",
    "Показать комнату"
  ],
  "Remove floor": [
    "Elimină pardoseala",
    "Удалить пол"
  ],
  "Remove wall": [
    "Elimină peretele",
    "Удалить стену"
  ],
  "Rotate 90°": [
    "Rotește 90°",
    "Повернуть на 90°"
  ],
  "Manufacturing check": [
    "Verificare producție",
    "Проверка производства"
  ],
  "Waste allowance (%)": [
    "Rezervă de pierderi (%)",
    "Запас на отходы (%)"
  ],
  "Collections": [
    "Colecții",
    "Подборки"
  ],
  "Create collection": [
    "Creează colecție",
    "Создать подборку"
  ],
  "Collection order": [
    "Ordine de colectare",
    "Порядок сбора"
  ],
  "Edit": [
    "Editează",
    "Редактировать"
  ],
  "New drawing": [
    "Desen nou",
    "Новый чертёж"
  ],
  "Drawing name": [
    "Nume desen",
    "Название чертежа"
  ],
  "Saved drawings": [
    "Desene salvate",
    "Сохранённые чертежи"
  ],
  "2D drawing": [
    "Desen 2D",
    "Чертёж 2D"
  ],
  "Snap edges": [
    "Aliniază muchiile",
    "Привязка краёв"
  ],
  "Add panel": [
    "Adaugă panou",
    "Добавить панель"
  ],
  "Panel details": [
    "Detalii panou",
    "Параметры панели"
  ],
  "Panel name": [
    "Nume panou",
    "Название панели"
  ],
  "Grain direction": [
    "Direcția fibrei",
    "Направление волокон"
  ],
  "Any direction": [
    "Orice direcție",
    "Любое направление"
  ],
  "Along height": [
    "Pe înălțime",
    "Вдоль высоты"
  ],
  "Remove panel": [
    "Elimină panoul",
    "Удалить панель"
  ],
  "Hardware": [
    "Feronerie",
    "Фурнитура"
  ],
  "Add fitting": [
    "Adaugă accesoriu",
    "Добавить фурнитуру"
  ],
  "Fitting": [
    "Accesoriu",
    "Фурнитура"
  ],
  "Specification or notes": [
    "Specificație sau note",
    "Спецификация или примечания"
  ],
  "Whole job": [
    "Întreaga lucrare",
    "Весь заказ"
  ],
  "Open in Cutting List": [
    "Deschide în lista de debitare",
    "Открыть в карте раскроя"
  ],
  "Manage Vans": [
    "Gestionează autoutilitare",
    "Управление фургонами"
  ],
  "Overview": [
    "Prezentare generală",
    "Обзор"
  ],
  "+ New Inspection": [
    "+ Inspecție nouă",
    "+ Новый осмотр"
  ],
  "Registered Vans": [
    "Autoutilitare înregistrate",
    "Зарегистрированные фургоны"
  ],
  "Back": [
    "Înapoi",
    "Назад"
  ],
  "Inspect": [
    "Inspectează",
    "Осмотреть"
  ],
  "Save Inspection": [
    "Salvează inspecția",
    "Сохранить осмотр"
  ],
  "Vehicle Inspection Form": [
    "Formular de inspecție auto",
    "Форма осмотра автомобиля"
  ],
  "Download Inspection PDF": [
    "Descarcă PDF inspecție",
    "Скачать PDF осмотра"
  ],
  "Save": [
    "Salvează",
    "Сохранить"
  ],
  "Height": [
    "Înălțime",
    "Высота"
  ],
  "Width": [
    "Lățime",
    "Ширина"
  ],
  "Depth": [
    "Adâncime",
    "Глубина"
  ],
  "Thickness": [
    "Grosime",
    "Толщина"
  ],
  "Length": [
    "Lungime",
    "Длина"
  ],
  "Quantity": [
    "Cantitate",
    "Количество"
  ],
  "Settings": [
    "Setări",
    "Настройки"
  ],
  "Room Builder": [
    "Constructor cameră",
    "Конструктор комнаты"
  ],
  "Fixings": [
    "Elemente de fixare",
    "Крепёж"
  ],
  "Hinges": [
    "Balamale",
    "Петли"
  ],
  "Legs": [
    "Picioare",
    "Ножки"
  ],
  "Panels": [
    "Panouri",
    "Панели"
  ],
  "Worktops": [
    "Blaturi",
    "Столешницы"
  ],
  "Units": [
    "Corpuri",
    "Шкафы"
  ],
  "Name": [
    "Nume",
    "Название"
  ],
  "Search": [
    "Caută",
    "Поиск"
  ],
  "Language": [
    "Limbă",
    "Язык"
  ],
  "Work Station": [
    "Stație de lucru",
    "Рабочая станция"
  ],
  "Start time": [
    "Ora de început",
    "Время начала"
  ],
  "Finish time": [
    "Ora de sfârșit",
    "Время окончания"
  ],
  "Notes": [
    "Note",
    "Примечания"
  ],
  "Today": [
    "Astăzi",
    "Сегодня"
  ],
  "Date": [
    "Dată",
    "Дата"
  ],
  "Monday": [
    "Luni",
    "Понедельник"
  ],
  "Tuesday": [
    "Marți",
    "Вторник"
  ],
  "Wednesday": [
    "Miercuri",
    "Среда"
  ],
  "Thursday": [
    "Joi",
    "Четверг"
  ],
  "Friday": [
    "Vineri",
    "Пятница"
  ],
  "Saturday": [
    "Sâmbătă",
    "Суббота"
  ],
  "Sunday": [
    "Duminică",
    "Воскресенье"
  ],
  "Panel": [
    "Panou",
    "Панель"
  ],
  "Worktop": [
    "Blat",
    "Столешница"
  ],
  "Objects": [
    "Obiecte",
    "Объекты"
  ],
  "Position": [
    "Poziție",
    "Положение"
  ],
  "Panel holes": [
    "Găuri în panou",
    "Отверстия в панели"
  ],
  "Trim & LED": [
    "Profile și LED",
    "Профили и LED"
  ],
  "Room": [
    "Cameră",
    "Комната"
  ],
  "View options": [
    "Opțiuni de vizualizare",
    "Параметры вида"
  ],
  "Materials": [
    "Materiale",
    "Материалы"
  ],
  "Material take-off": [
    "Necesar de materiale",
    "Ведомость материалов"
  ],
  "Details": [
    "Detalii",
    "Детали"
  ],
  "Saved": [
    "Salvate",
    "Сохранённые"
  ],
  "File": [
    "Fișier",
    "Файл"
  ],
  "Exit": [
    "Ieșire",
    "Выход"
  ],
  "Full screen": [
    "Ecran complet",
    "Полный экран"
  ],
  "New": [
    "Nou",
    "Новый"
  ],
  "Workshop PDF": [
    "PDF atelier",
    "PDF для цеха"
  ],
  "Download CNC DXF": [
    "Descarcă DXF pentru CNC",
    "Скачать DXF для ЧПУ"
  ],
  "Download CNC BPP": [
    "Descarcă BPP pentru CNC",
    "Скачать BPP для ЧПУ"
  ],
  "Cutting list": [
    "Listă de debitare",
    "Карта раскроя"
  ],
  "Send to Cutting List": [
    "Trimite la lista de debitare",
    "Отправить в карту раскроя"
  ],
  "Save drawing": [
    "Salvează desenul",
    "Сохранить чертёж"
  ],
  "Name your project": [
    "Denumește proiectul",
    "Назовите проект"
  ],
  "Enter project name": [
    "Introdu numele proiectului",
    "Введите название проекта"
  ],
  "Biesse BPP export": [
    "Export Biesse BPP",
    "Экспорт Biesse BPP"
  ],
  "Worktop name": [
    "Nume blat",
    "Название столешницы"
  ],
  "Unit name": [
    "Nume corp",
    "Название шкафа"
  ],
  "Auto": [
    "Automat",
    "Авто"
  ],
  "Drawer gap (mm)": [
    "Spațiu între sertare (mm)",
    "Зазор между ящиками (мм)"
  ],
  "Drawer type": [
    "Tip sertar",
    "Тип ящика"
  ],
  "Internal — behind doors": [
    "Interior — în spatele ușilor",
    "Внутренний — за дверями"
  ],
  "Drawer section height (mm)": [
    "Înălțime secțiune sertare (mm)",
    "Высота секции ящиков (мм)"
  ],
  "Height above carcass base (mm)": [
    "Înălțime deasupra bazei corpului (mm)",
    "Высота над основанием корпуса (мм)"
  ],
  "Drawer section base from ground (mm)": [
    "Baza secțiunii de sertare de la podea (mm)",
    "Основание секции ящиков от пола (мм)"
  ],
  "Height from ground (mm)": [
    "Înălțime de la podea (mm)",
    "Высота от пола (мм)"
  ],
  "Door operation": [
    "Acționare uși",
    "Управление дверями"
  ],
  "Drawer operation": [
    "Acționare sertare",
    "Управление ящиками"
  ],
  "Open all doors": [
    "Deschide toate ușile",
    "Открыть все двери"
  ],
  "Close all doors": [
    "Închide toate ușile",
    "Закрыть все двери"
  ],
  "Open all drawers": [
    "Deschide toate sertarele",
    "Открыть все ящики"
  ],
  "Close all drawers": [
    "Închide toate sertarele",
    "Закрыть все ящики"
  ],
  "Open": [
    "Deschide",
    "Открыть"
  ],
  "Resize": [
    "Redimensionează",
    "Изменить размер"
  ],
  "Rotate": [
    "Rotește",
    "Повернуть"
  ],
  "Measure": [
    "Măsoară",
    "Измерить"
  ],
  "Axes": [
    "Axe",
    "Оси"
  ],
  "Fit": [
    "Încadrează",
    "Вписать"
  ],
  "View": [
    "Vedere",
    "Вид"
  ],
  "Front": [
    "Față",
    "Спереди"
  ],
  "Side": [
    "Lateral",
    "Сбоку"
  ],
  "Top": [
    "Sus",
    "Сверху"
  ],
  "Bend": [
    "Îndoaie",
    "Согнуть"
  ],
  "Round": [
    "Rotunjește",
    "Скруглить"
  ],
  "Hole": [
    "Gaură",
    "Отверстие"
  ],
  "Dimensions": [
    "Dimensiuni",
    "Размеры"
  ],
  "Flip": [
    "Inversează",
    "Отразить"
  ],
  "Lock": [
    "Blochează",
    "Заблокировать"
  ],
  "Unlock": [
    "Deblochează",
    "Разблокировать"
  ],
  "Main drawing tools": [
    "Unelte principale de desen",
    "Основные инструменты чертежа"
  ],
  "More drawing tools": [
    "Alte unelte de desen",
    "Дополнительные инструменты чертежа"
  ],
  "Workspace controls": [
    "Comenzi spațiu de lucru",
    "Управление рабочей областью"
  ],
  "Dismiss message": [
    "Închide mesajul",
    "Закрыть сообщение"
  ]
};
export function translate(label:string,language:StaffLanguage){return language==='en'?label:dictionary[label]?.[language==='ro'?0:1]??label}
export function useStaffTranslation(){const language=useContext(StaffLanguageContext);return (label:string)=>translate(label,language)}
