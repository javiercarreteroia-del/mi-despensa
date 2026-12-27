const FAMILY_ORDER=['Congelados','Refrigerados','Frutas','Líquidos','Droguería','Perfumería','Verduras','Panadería','Alimentación seca','Otros'];
function familyOf(name){
 const t=String(name).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const has=re=>re.test(t);
 if(has(/\b(congelad[oa]s?|ultracongelad[oa]s?|helados?|sorbetes?|cubitos de hielo)\b/))return 'Congelados';
 if(has(/\b(champ[uú]s?|acondicionador|perfume|colonia|desodorante|crema corporal|crema facial|crema de manos|jabon|gel de (ducha|ba[nñ]o)|pasta de dientes|dent[ií]frico|cepillo de dientes|maquillaje|jabon de manos|jabon de tocador|cuchillas de afeitar|r[oó]llon)\b/))return 'Perfumería';
 if(has(/\b(detergente|lej[ií]a|suavizante|limpiador|limpiacristales|fregasuelos|lavavajillas|amoniaco|desinfectante|quitagrasas|papel higienico|papel de cocina|bolsas de basura|estropajo|ambientador)\b/))return 'Droguería';
 if(has(/\b(yogur(?:t)?(?:s|es)?|quesos?|mantequilla|nata|crema fresca|fiambre|jamon cocido|salchichas frescas|huevos?|tofu|pollo|carne fresca|pescado fresco|leche fresca|requeson|postres lacteos)\b/))return 'Refrigerados';
 if(has(/\b(agua|leche|zumo|jugo|refresco|cerveza|vino|batido|bebida|cafe frio|aceite|vinagre|caldo)\b/))return 'Líquidos';
 if(has(/\b(manzanas?|peras?|platanos?|naranjas?|mandarinas?|fresas?|uvas?|kiwis?|melones?|sandias?|melocotones?|limones?|aguacates?|pinas?|mangos?|cerezas?|ciruelas?|frambuesas?|arandanos?|fruta)\b/))return 'Frutas';
 if(has(/\b(tomate frito|salsa de tomate)\b/))return 'Alimentación seca';
 if(has(/\b(tomates?|patatas?|cebollas?|ajos?|zanahorias?|lechugas?|pimientos?|calabacines?|berenjenas?|brocoli|espinacas?|pepinos?|coliflor|verduras?|champi[nñ]ones?)\b/))return 'Verduras';
 if(has(/\b(pan|barra de pan|bollos?|croissants?|magdalenas?|tortillas de trigo)\b/))return 'Panadería';
 if(has(/\b(arroz|pasta|macarrones|espaguetis|harina|azucar|galletas?|cereales|cafe|sal|lentejas?|garbanzos?|alubias?|conservas?|atun|tomate frito|chocolate|salsa|especias?|avena|frutos secos)\b/))return 'Alimentación seca';
 return 'Otros';
}
