// ===== 20 подработок (из GDD) =====
// req: условия доступа. gear — нужна вещь, stat — нужна характеристика, course — курс.
// energy — расход энергии. risk: low|mid|high (high даёт диапазон с шансом провала).

export const JOBS = [
  { id: 'courier',   name: 'Курьер',              icon: '🛵', risk: 'low',  energy: 10, pay: [150, 500],    rep: 1, req: {} },
  { id: 'promoter',  name: 'Промоутер',           icon: '📣', risk: 'low',  energy: 12, pay: [100, 300],    rep: 2, req: {} },
  { id: 'loader',    name: 'Грузчик',             icon: '📦', risk: 'mid',  energy: 22, pay: [300, 700],    rep: 0, req: {} },
  { id: 'barista',   name: 'Бариста',             icon: '☕', risk: 'low',  energy: 12, pay: [400, 900],    rep: 2, req: { money: 500 } },
  { id: 'waiter',    name: 'Официант',            icon: '🍽️', risk: 'mid',  energy: 16, pay: [500, 1200],   rep: 3, req: { money: 500 } },
  { id: 'animator',  name: 'Аниматор',            icon: '🎭', risk: 'mid',  energy: 18, pay: [700, 1500],   rep: 4, req: { money: 1000 } },
  { id: 'nanny',     name: 'Няня',                icon: '🍼', risk: 'low',  energy: 14, pay: [600, 1200],   rep: 5, req: {} },
  { id: 'tutor',     name: 'Репетитор',           icon: '📚', risk: 'low',  energy: 12, pay: [1000, 2500],  rep: 4, req: { stat: { intellect: 30 } } },
  { id: 'copywriter',name: 'Копирайтер',          icon: '✍️', risk: 'low',  energy: 10, pay: [1200, 3000],  rep: 2, req: { gear: 'pc' } },
  { id: 'photo',     name: 'Фотограф',            icon: '📸', risk: 'mid',  energy: 15, pay: [1500, 3500],  rep: 4, req: { gear: 'camera' } },
  { id: 'editor',    name: 'Монтажёр',            icon: '🎬', risk: 'low',  energy: 14, pay: [1800, 4500],  rep: 3, req: { gear: 'pc' } },
  { id: 'taxi',      name: 'Таксист',             icon: '🚕', risk: 'mid',  energy: 18, pay: [1500, 5000],  rep: 2, req: { gear: 'car' } },
  { id: 'fooddeliv', name: 'Доставщик еды',       icon: '🍕', risk: 'low',  energy: 12, pay: [800, 2500],   rep: 1, req: { gear: 'bike' } },
  { id: 'manicure',  name: 'Мастер маникюра',     icon: '💅', risk: 'mid',  energy: 15, pay: [2500, 6000],  rep: 3, req: { money: 10000 } },
  { id: 'electric',  name: 'Электрик',            icon: '🔌', risk: 'mid',  energy: 20, pay: [3000, 7000],  rep: 2, req: { course: 'electric' } },
  { id: 'plumber',   name: 'Сантехник',           icon: '🔧', risk: 'mid',  energy: 20, pay: [3000, 7000],  rep: 2, req: { course: 'plumbing' } },
  { id: 'host',      name: 'Ведущий мероприятий', icon: '🎙️', risk: 'high', energy: 22, pay: [5000, 12000], rep: 5, req: { stat: { charisma: 50 } } },
  { id: 'streamer',  name: 'Стример',             icon: '🎮', risk: 'high', energy: 18, pay: [0, 15000],    rep: 5, repNeg: -3, req: { gear: 'pc' } },
  { id: 'blogger',   name: 'Блогер',              icon: '🤳', risk: 'high', energy: 18, pay: [0, 20000],    rep: 8, repNeg: -5, req: { gear: 'camera' } },
  { id: 'consultant',name: 'Консультант',         icon: '💼', risk: 'mid',  energy: 16, pay: [6000, 15000], rep: 5, req: { stat: { intellect: 60 } } },
];

export const RISK_LABEL = {
  low:  { text: 'Низкий риск',  cls: 'tag--low' },
  mid:  { text: 'Средний риск', cls: 'tag--mid' },
  high: { text: 'Высокий риск', cls: 'tag--high' },
};
