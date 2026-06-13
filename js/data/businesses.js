// ===== 20 БИЗНЕСОВ (Часть II, встроено) =====
// startCost — запуск. income/expense — диапазон в день. staff — сотрудники.
// reqStage/reqRep — требования. npc{id,minLevel} — нужна дружба. difficulty 1–5.

export const BUSINESSES = [
  { id:'courier_service',   name:'Служба доставки',     icon:'🛵', startCost:80000,   income:[6000,15000],   expense:[2000,4000],   staff:3,  reqStage:2, reqRep:10, npc:{id:'mitya',minLevel:3},   difficulty:2 },
  { id:'coffee_point',      name:'Кофейня',             icon:'☕', startCost:150000,  income:[8000,18000],   expense:[3000,6000],   staff:2,  reqStage:2, reqRep:12, npc:{id:'zaven',minLevel:2},   difficulty:2 },
  { id:'convenience_store', name:'Магазин у дома',      icon:'🏪', startCost:200000,  income:[10000,22000],  expense:[5000,9000],   staff:2,  reqStage:2, reqRep:12, npc:{id:'zukhra',minLevel:2},  difficulty:2 },
  { id:'repair_crew',       name:'Ремонтная бригада',   icon:'🛠️', startCost:100000,  income:[12000,30000],  expense:[4000,8000],   staff:4,  reqStage:2, reqRep:8,  npc:{id:'tolyan',minLevel:2},  difficulty:3 },
  { id:'beauty_salon',      name:'Салон красоты',       icon:'💇', startCost:250000,  income:[12000,28000],  expense:[5000,10000],  staff:3,  reqStage:3, reqRep:18, npc:{id:'zhanna',minLevel:3},  difficulty:3 },
  { id:'event_agency',      name:'Ивент-агентство',     icon:'🎉', startCost:180000,  income:[15000,45000],  expense:[6000,14000],  staff:3,  reqStage:3, reqRep:25, npc:{id:'kristina',minLevel:3},difficulty:3 },
  { id:'gym',               name:'Фитнес-зал',          icon:'🏋️', startCost:400000,  income:[15000,35000],  expense:[8000,15000],  staff:4,  reqStage:3, reqRep:22, npc:{id:'ruslan',minLevel:3},  difficulty:3 },
  { id:'it_studio',         name:'IT-студия',           icon:'💻', startCost:300000,  income:[20000,60000],  expense:[8000,20000],  staff:4,  reqStage:3, reqRep:25, npc:{id:'kostya',minLevel:3},  difficulty:4 },
  { id:'gadget_shop',       name:'Магазин гаджетов',    icon:'📱', startCost:350000,  income:[18000,50000],  expense:[8000,18000],  staff:2,  reqStage:3, reqRep:20, npc:{id:'edik',minLevel:3},    difficulty:3 },
  { id:'flower_shop',       name:'Цветочный магазин',   icon:'🌷', startCost:220000,  income:[10000,35000],  expense:[4000,9000],   staff:2,  reqStage:3, reqRep:16, npc:{id:'tamara',minLevel:3},  difficulty:2 },
  { id:'auto_service',      name:'Автосервис',          icon:'🔧', startCost:500000,  income:[20000,55000],  expense:[10000,22000], staff:5,  reqStage:3, reqRep:22, npc:{id:'damir',minLevel:3},   difficulty:4 },
  { id:'shawarma_chain',    name:'Сеть точек питания',  icon:'🥙', startCost:600000,  income:[25000,70000],  expense:[12000,28000], staff:6,  reqStage:3, reqRep:28, npc:{id:'zaven',minLevel:3},   difficulty:4 },
  { id:'market_stalls',     name:'Торговые места',      icon:'🏬', startCost:450000,  income:[20000,50000],  expense:[9000,18000],  staff:4,  reqStage:3, reqRep:28, npc:{id:'viktor',minLevel:3},  difficulty:3 },
  { id:'coworking',         name:'Коворкинг',           icon:'🏢', startCost:800000,  income:[30000,70000],  expense:[12000,25000], staff:3,  reqStage:4, reqRep:30, npc:{id:'lyudmila',minLevel:3},difficulty:3 },
  { id:'restaurant',        name:'Ресторан',            icon:'🍷', startCost:1500000, income:[60000,150000], expense:[25000,55000], staff:10, reqStage:4, reqRep:50, npc:{id:'garik',minLevel:4},   difficulty:5 },
  { id:'clothing_brand',    name:'Fashion-бренд',       icon:'👗', startCost:1200000, income:[50000,140000], expense:[20000,50000], staff:6,  reqStage:4, reqRep:48, npc:{id:'elvira',minLevel:4},  difficulty:4 },
  { id:'fitness_chain',     name:'Сеть фитнес-клубов',  icon:'💪', startCost:2500000, income:[100000,250000],expense:[40000,90000], staff:15, reqStage:4, reqRep:48, npc:{id:'zakhar',minLevel:4},  difficulty:5 },
  { id:'media_holding',     name:'Медиахолдинг',        icon:'📺', startCost:3000000, income:[120000,300000],expense:[45000,100000],staff:12, reqStage:5, reqRep:66, npc:{id:'polina',minLevel:4},  difficulty:5 },
  { id:'franchise_network', name:'Франшизная сеть',     icon:'®️', startCost:5000000, income:[200000,500000],expense:[60000,150000],staff:25, reqStage:5, reqRep:65, npc:{id:'artur',minLevel:4},   difficulty:5 },
  { id:'holding',           name:'Холдинг',             icon:'🏛️', startCost:15000000,income:[500000,2000000],expense:[150000,600000],staff:40,reqStage:6, reqRep:90, npc:{id:'robert',minLevel:4},  difficulty:5 },
];
