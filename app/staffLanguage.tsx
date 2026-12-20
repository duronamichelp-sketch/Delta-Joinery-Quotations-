'use client';
import {createContext,useContext} from 'react';
export type StaffLanguage='en'|'ro'|'ru';
export const StaffLanguageContext=createContext<StaffLanguage>('en');
const dictionary:Record<string,[string,string]>={
  "What are we building today?": ["Ce construim astăzi?", "Что мы сегодня создаём?"],
  "Project type": ["Tip de proiect", "Тип проекта"],
  "Cabinets": ["Dulapuri", "Шкафы"],
  "Cabinets and wardrobes": ["Dulapuri și șifoniere", "Кухонные шкафы и гардеробы"],
  "Home furniture": ["Mobilier pentru casă", "Мебель для дома"],
  "Shelving and custom furniture": ["Rafturi și mobilier personalizat", "Стеллажи и мебель на заказ"],
  "Stairs": ["Scări", "Лестницы"],
  "Custom panel and tread layout": ["Configurare de panouri și trepte", "Компоновка панелей и ступеней"],
  "Room doors and frames": ["Uși de interior și tocuri", "Межкомнатные двери и коробки"],
  "3D joinery design": ["Proiectare 3D de tâmplărie", "3D-проектирование столярных изделий"],

  "Additional tools": ["Instrumente suplimentare","Дополнительные инструменты"],
  "Drag calculator to move it": ["Trageți calculatorul pentru a-l muta","Перетащите калькулятор, чтобы переместить его"],
  "Move calculator with arrow keys or drag": ["Mutați calculatorul cu săgețile sau prin glisare","Перемещайте калькулятор стрелками или перетаскиванием"],
  "Reset calculator position": ["Resetează poziția calculatorului","Сбросить положение калькулятора"],
  "Reset position": ["Resetează poziția","Сбросить позицию"],
  "Calculator": ["Calculator","Калькулятор"],
  "History": ["Istoric","История"],
  "Close calculator": ["Închide calculatorul","Закрыть калькулятор"],
  "Calculator view": ["Vizualizare calculator","Режим калькулятора"],
  "Saved on this device": ["Salvat pe acest dispozitiv","Сохранено на этом устройстве"],
  "Clear history": ["Șterge istoricul","Очистить историю"],
  "Clear all calculator history?": ["Ștergeți tot istoricul calculatorului?","Очистить всю историю калькулятора?"],
  "Use result": ["Folosește rezultatul","Использовать результат"],
  "No calculations saved yet.": ["Nu există calcule salvate.","Нет сохранённых вычислений."],
  "Select a result to reuse it.": ["Selectați un rezultat pentru a-l reutiliza.","Выберите результат для повторного использования."],
  "Calculation": ["Calcul","Вычисление"],
  "Result": ["Rezultat","Результат"],
  "Clear calculation": ["Șterge calculul","Очистить вычисление"],
  "Backspace": ["Șterge ultimul caracter","Удалить последний символ"],
  "Invalid calculation": ["Calcul nevalid","Неверное выражение"],
  "Cannot divide by zero": ["Nu se poate împărți la zero","Деление на ноль невозможно"],
  "Browser storage is unavailable. History is session only.": ["Stocarea browserului nu este disponibilă. Istoricul este păstrat doar pentru sesiune.","Хранилище браузера недоступно. История сохраняется только в текущем сеансе."],
  "Calculations saved automatically on this device.": ["Calculele sunt salvate automat pe acest dispozitiv.","Вычисления автоматически сохраняются на этом устройстве."],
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
  ],
  "DELTA JOINERY / TOOLS": [
    "DELTA JOINERY / UNELTE",
    "DELTA JOINERY / ИНСТРУМЕНТЫ"
  ],
  "Manage saved client, supplier and site locations.": [
    "Gestionează locațiile salvate ale clienților, furnizorilor și șantierelor.",
    "Управление сохранёнными адресами клиентов, поставщиков и объектов."
  ],
  "Site calculators for slats, floors, angles and edging rolls.": [
    "Calculatoare pentru lamele, pardoseli, unghiuri și role de cant.",
    "Калькуляторы реек, полов, углов и рулонов кромки."
  ],
  "Practical calculators and site information for joinery work.": [
    "Calculatoare practice și informații pentru lucrări de tâmplărie.",
    "Практические калькуляторы и информация для столярных работ."
  ],
  "Workshop timesheets": [
    "Pontaj atelier",
    "Табели цеха"
  ],
  "Locations and Eircodes": [
    "Locații și coduri Eircode",
    "Адреса и коды Eircode"
  ],
  "Jobsite calculators": [
    "Calculatoare de șantier",
    "Калькуляторы для объекта"
  ],
  "Sheets, kerf and cutting layouts": [
    "Plăci, lățime de tăiere și scheme de debitare",
    "Листы, ширина пропила и схемы раскроя"
  ],
  "Cabinet and wardrobe references": [
    "Desene de corpuri și dulapuri",
    "Чертежи шкафов и гардеробов"
  ],
  "Collection runs and supplies": [
    "Rute de colectare și materiale",
    "Маршруты сбора и материалы"
  ],
  "Vehicle checks and reports": [
    "Verificări auto și rapoarte",
    "Проверки автомобилей и отчёты"
  ],
  "Save changes": [
    "Salvează modificările",
    "Сохранить изменения"
  ],
  "Save address": [
    "Salvează adresa",
    "Сохранить адрес"
  ],
  "Search saved addresses": [
    "Caută adrese salvate",
    "Поиск сохранённых адресов"
  ],
  "Search by client, location or Eircode…": [
    "Caută după client, locație sau Eircode…",
    "Поиск по клиенту, адресу или Eircode…"
  ],
  "Client – Lucan": [
    "Client – Lucan",
    "Клиент – Lucan"
  ],
  "Saved addresses": [
    "Adrese salvate",
    "Сохранённые адреса"
  ],
  "Matching addresses": [
    "Adrese găsite",
    "Найденные адреса"
  ],
  "No matches found. Try a different name or Eircode.": [
    "Nu s-au găsit rezultate. Încearcă alt nume sau cod Eircode.",
    "Совпадений нет. Попробуйте другое имя или Eircode."
  ],
  "Saved to cloud — available on desktop and mobile": [
    "Salvat în cloud — disponibil pe calculator și telefon",
    "Сохранено в облаке — доступно на компьютере и телефоне"
  ],
  "Blade kerf (mm)": [
    "Lățimea tăieturii (mm)",
    "Ширина пропила (мм)"
  ],
  "Trim per edge (mm)": [
    "Rezervă pe margine (mm)",
    "Припуск по краю (мм)"
  ],
  "Sheet size": [
    "Dimensiunea plăcii",
    "Размер листа"
  ],
  "Cutting start corner": [
    "Colțul de pornire al debitării",
    "Начальный угол раскроя"
  ],
  "Grain left to right": [
    "Fibra de la stânga la dreapta",
    "Волокна слева направо"
  ],
  "Top left": [
    "Stânga sus",
    "Верхний левый"
  ],
  "Top right": [
    "Dreapta sus",
    "Верхний правый"
  ],
  "Bottom left": [
    "Stânga jos",
    "Нижний левый"
  ],
  "Bottom right": [
    "Dreapta jos",
    "Нижний правый"
  ],
  "On": [
    "Activat",
    "Вкл."
  ],
  "Off": [
    "Dezactivat",
    "Выкл."
  ],
  "Part name": [
    "Nume piesă",
    "Название детали"
  ],
  "Sheets required": [
    "Plăci necesare",
    "Требуется листов"
  ],
  "Pieces requested": [
    "Piese solicitate",
    "Требуется деталей"
  ],
  "Estimated waste": [
    "Pierderi estimate",
    "Расчётные отходы"
  ],
  "Sheet grain runs left to right. Choose which side of each piece follows the grain.": [
    "Fibra plăcii merge de la stânga la dreapta. Alege latura fiecărei piese care urmează fibra.",
    "Волокна листа идут слева направо. Выберите сторону каждой детали вдоль волокон."
  ],
  "Grain is off. Pieces can rotate when Allow rotation is selected.": [
    "Direcția fibrei este dezactivată. Piesele se pot roti dacă rotirea este permisă.",
    "Направление волокон отключено. Детали можно поворачивать, если поворот разрешён."
  ],
  "Check the kerf, trim and cutting order before cutting.": [
    "Verifică lățimea tăieturii, rezervele și ordinea debitării înainte de tăiere.",
    "Перед раскроем проверьте ширину пропила, припуски и порядок резки."
  ],
  "New Project": [
    "Proiect nou",
    "Новый проект"
  ],
  "Along sheet": [
    "Pe lungimea plăcii",
    "Вдоль листа"
  ],
  "Across sheet": [
    "Pe lățimea plăcii",
    "Поперёк листа"
  ],
  "Edges not specified": [
    "Muchii nespecificate",
    "Кромки не указаны"
  ],
  "BESPOKE INTERIORS · WORKSHOP CUTTING PLAN": [
    "INTERIOARE LA COMANDĂ · PLAN DE DEBITARE",
    "ИНТЕРЬЕРЫ НА ЗАКАЗ · ПЛАН РАСКРОЯ"
  ],
  "Measurements calculated in 0.05 mm increments. Confirm the sheet size, kerf and cutting order before cutting. Check grain direction when grain is enabled.": [
    "Măsurători calculate în pași de 0,05 mm. Confirmă dimensiunea plăcii, lățimea tăieturii și ordinea debitării. Verifică direcția fibrei dacă este activată.",
    "Размеры рассчитаны с шагом 0,05 мм. Проверьте размер листа, ширину пропила и порядок раскроя. При включённом учёте волокон проверьте их направление."
  ],
  "Editing this recalculates the gap.": [
    "Modificarea recalculează spațiul.",
    "Изменение пересчитывает зазор."
  ],
  "Editing this recalculates the slat face.": [
    "Modificarea recalculează lățimea lamelei.",
    "Изменение пересчитывает ширину рейки."
  ],
  "Used for the finished wall depth.": [
    "Folosit pentru adâncimea finală a peretelui.",
    "Используется для расчёта итоговой толщины стены."
  ],
  "Add top horizontal slat — between first and last slat": [
    "Adaugă lamelă orizontală sus — între prima și ultima lamelă",
    "Добавить верхнюю горизонтальную рейку между первой и последней рейкой"
  ],
  "Add bottom horizontal slat — between first and last slat": [
    "Adaugă lamelă orizontală jos — între prima și ultima lamelă",
    "Добавить нижнюю горизонтальную рейку между первой и последней рейкой"
  ],
  "First + last slats fixed to wall edges": [
    "Prima și ultima lamelă fixate la marginile peretelui",
    "Первая и последняя рейки закреплены по краям стены"
  ],
  "Top profile / depth": [
    "Profil superior / adâncime",
    "Вид сверху / глубина"
  ],
  "Finished wall thickness": [
    "Grosimea finală a peretelui",
    "Итоговая толщина стены"
  ],
  "Outside diameter (mm)": [
    "Diametru exterior (mm)",
    "Наружный диаметр (мм)"
  ],
  "Inside diameter (mm)": [
    "Diametru interior (mm)",
    "Внутренний диаметр (мм)"
  ],
  "Edging thickness (mm)": [
    "Grosime cant (mm)",
    "Толщина кромки (мм)"
  ],
  "Enter mm": [
    "Introdu mm",
    "Введите мм"
  ],
  "e.g. Reception feature wall": [
    "De ex. perete decorativ recepție",
    "Напр. декоративная стена в приёмной"
  ]
};
export function translate(label:string,language:StaffLanguage){return language==='en'?label:dictionary[label]?.[language==='ro'?0:1]??label}
export function useStaffTranslation(){const language=useContext(StaffLanguageContext);return (label:string)=>translate(label,language)}
