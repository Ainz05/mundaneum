// Données de démonstration fictives du module MUNDAFLOW (ERP facultatif).

export const EMOD = {
 dash:{l:'Tableau de bord',s:'Tableau',d:'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z'},
 stocks:{l:'Stocks',s:'Stocks',d:'M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8'},
 purchases:{l:'Achats',s:'Achats',d:'M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h4'},
 suppliers:{l:'Fournisseurs',s:'Fourniss.',d:'M1 6h13v11H1zM14 10h4l3 3v4h-7M4 19a2 2 0 1 0 4 0a2 2 0 1 0-4 0M15 19a2 2 0 1 0 4 0a2 2 0 1 0-4 0'},
 events:{l:'Événements',s:'Événements',d:'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4'},
 budget:{l:'Budget',s:'Budget',d:'M3 7h18v12H3zM3 11h18M16 15h2'}
};
export const EORD = ['dash','stocks','purchases','suppliers','events','budget'];
export const EROLES = {
 admin:{l:'Direction / Admin',m:['dash','stocks','purchases','suppliers','events','budget']},
 logi:{l:'Régisseur·euse logistique',m:['dash','stocks','events','purchases'],req:true},
 buyer:{l:'Responsable achats & compta',m:['dash','purchases','suppliers','budget']},
 proj:{l:'Chargé·e de projets / médiation',m:['dash','events','stocks'],ro:true},
 it:{l:'Technicien·ne IT',m:['dash','stocks','purchases'],req:true,cat:'Informatique'}
};
export const EMATRIX = {
 admin:{stocks:'●',purchases:'●',suppliers:'●',events:'●',budget:'●'},
 logi:{stocks:'●',purchases:'◐',suppliers:'○',events:'●',budget:'○'},
 buyer:{stocks:'○',purchases:'●',suppliers:'●',events:'○',budget:'●'},
 proj:{stocks:'◐',purchases:'○',suppliers:'○',events:'●',budget:'○'},
 it:{stocks:'◐',purchases:'◐',suppliers:'○',events:'○',budget:'○'}
};
export const EARTS = [
 {id:1,name:'Ramettes A4 80 g',cat:'Bureau',qty:6,min:10,unit:'paquets',loc:'Réserve B1',price:4.2,sups:[1,5],w:['carton',2.5]},
 {id:2,name:'Toner laser noir',cat:'Bureau',qty:4,min:3,unit:'pièces',loc:'Réserve B1',price:68,sups:[1,5]},
 {id:3,name:'Classeurs à levier',cat:'Bureau',qty:48,min:20,unit:'pièces',loc:'Réserve B2',price:3.1,sups:[1,5],w:['carton',0.6]},
 {id:4,name:'Portables de prêt',cat:'Informatique',qty:7,min:4,unit:'pièces',loc:'Local IT',price:720,sups:[2,4]},
 {id:5,name:'Câbles HDMI 2 m',cat:'Informatique',qty:3,min:8,unit:'pièces',loc:'Local IT',price:9.5,sups:[2,4]},
 {id:6,name:'Vidéoprojecteurs',cat:'Informatique',qty:4,min:2,unit:'pièces',loc:'Local IT',price:540,sups:[2,4]},
 {id:7,name:'Cimaises modulaires 1×2 m',cat:'Exposition',qty:34,min:20,unit:'pièces',loc:'Dépôt expo',price:85,sups:[3,4],w:['mdf',14]},
 {id:8,name:'Socles MDF blancs',cat:'Exposition',qty:9,min:12,unit:'pièces',loc:'Dépôt expo',price:60,sups:[3,4],w:['mdf',9]},
 {id:9,name:'Spots LED sur rail',cat:'Exposition',qty:0,min:10,unit:'pièces',loc:'Dépôt expo',price:42,sups:[4,3],w:['led',0.4]}
];
export const ESUPS = [
 {id:1,name:'Papeterie Hennuyère SA',city:'Mons',contact:'Claire Dumont',email:'c.dumont@papeterie-hennuyere.example',phone:'065 00 00 01',delay:2,cond:'30 j fin de mois, franco 150 €',f:1,h:[['BC-2026-012','Enveloppes et papier',412.5],['BC-2026-030','Classeurs',186]]},
 {id:2,name:'Data Meuse SRL',city:'Namur',contact:'Thomas Lejeune',email:'t.lejeune@datameuse.example',phone:'081 00 00 02',delay:5,cond:'30 j, garantie 3 ans',f:1,h:[['BC-2026-019','Portables de prêt',2880]]},
 {id:3,name:'Atelier Scéno Borinage SC',city:'Frameries',contact:'Inès Ouali',email:'ines@sceno-borinage.example',phone:'065 00 00 03',delay:15,cond:'Acompte 30 %',f:1.06,h:[['BC-2026-008','Cimaises modulaires',3400]]},
 {id:4,name:'Lumen Belgica SA',city:'Liège',contact:'Marc Peeters',email:'m.peeters@lumen-belgica.example',phone:'04 000 00 04',delay:10,cond:'60 j, remise 5 % au-delà de 2 000 €',f:.95,h:[]},
 {id:5,name:'Emballages Dupuis SRL',city:'Tournai',contact:'Sarah Collin',email:'s.collin@dupuis.example',phone:'069 00 00 05',delay:3,cond:'Comptant, −2 %',f:.98,h:[['BC-2026-025','Cartons de transport',240]]}
];
export const EPUR = [
 {id:'p1',ref:'BC-2026-041',art:9,qty:24,ev:3,st:'commande',sup:4,unit:39.9,late:3,inv:null},
 {id:'p2',ref:'BC-2026-043',art:2,qty:10,ev:null,st:'facture',sup:1,unit:68,late:0,inv:726.8},
 {id:'p3',ref:'DA-2026-017',art:5,qty:8,ev:2,st:'demande',sup:null,unit:0,late:0,inv:null}
];
export const EEVS = [
 {id:1,type:'Atelier',title:'Atelier « Ma première fiche »',date:'10/12/2026',place:'Salle pédagogique',cap:25,budget:400,status:'planned',needs:[{art:1,q:2},{art:3,q:25}],tasks:[{t:'Préparer les fiches modèles',who:'Léa (médiation)',due:'03/12',done:true},{t:'Confirmer la classe inscrite',who:'Léa (médiation)',due:'05/12',done:false}],res:[{n:'École communale de Jemappes, 5e primaire',p:25}]},
 {id:2,type:'Conférence',title:'Conférence « Paul Otlet, le web avant le web »',date:'15/01/2027',place:'Auditorium',cap:80,budget:1200,status:'planned',needs:[{art:6,q:1},{art:5,q:4},{art:4,q:2}],tasks:[{t:'Confirmer l’intervenant',who:'Direction',due:'10/12',done:true},{t:'Tester la sonorisation',who:'IT',due:'14/01',done:false}],res:[{n:'Grand public (billetterie)',p:54},{n:'Groupe d’étudiants',p:12}]},
 {id:3,type:'Exposition',title:'Exposition « Classer le monde »',date:'06/02 → 31/05/2027',place:'Grande salle',cap:120,budget:18000,status:'planned',needs:[{art:7,q:40},{art:8,q:16},{art:9,q:24}],tasks:[{t:'Plan de scénographie',who:'Régie',due:'15/12',done:true},{t:'Commander l’éclairage',who:'Achats',due:'20/12',done:false},{t:'Monter les cimaises',who:'Régie',due:'25/01',done:false}],res:[{n:'Visite presse du vernissage',p:20}]}
];
export const EMOVES = [
 {id:'m1',t:'Sortie',art:3,q:12,why:'Atelier d’octobre',when:'18/11'},
 {id:'m2',t:'Entrée',art:2,q:10,why:'BC-2026-043',when:'20/11'},
 {id:'m3',t:'Sortie',art:9,q:6,why:'Remplacement salle 2',when:'22/11'}
];
export const EEXP = [
 {l:'BC-2026-043 · Papeterie Hennuyère SA',a:680,ev:null,when:'20/11'},
 {l:'Location d’une nacelle pour le montage',a:1450,ev:3,when:'14/11'},
 {l:'Impression des invitations',a:310,ev:2,when:'08/11'}
];

/** État initial d'un ERP vierge de démo. */
export const erpSeed = () => JSON.parse(JSON.stringify({
  arts: EARTS, sups: ESUPS, pur: EPUR, evs: EEVS, moves: EMOVES, exp: EEXP, extra: 0, ref: 44, da: 18,
}))

/** Budget annuel de démo. */
export const BUDGET = { total: 85000, baseSpent: 51200, baseEngaged: 13642.4 }
