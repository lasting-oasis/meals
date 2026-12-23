/* A Year at the Table: Spanish. English is the source; this file only translates what is shown.
   Recipe text comes from data/es-mNN.json (one file per month), shopping names from data/es-pantry.json. */
(function (root) {
  "use strict";
  var KEY = "year-at-the-table:lang";
  var doc = root.document;
  var lang = "en";
  try { if (root.localStorage.getItem(KEY) === "es") lang = "es"; } catch (e) { /* English */ }

  var MO = { January: "enero", February: "febrero", March: "marzo", April: "abril", May: "mayo", June: "junio", July: "julio", August: "agosto", September: "septiembre", October: "octubre", November: "noviembre", December: "diciembre" };
  var MS = { Jan: "ene", Feb: "feb", Mar: "mar", Apr: "abr", May: "may", Jun: "jun", Jul: "jul", Aug: "ago", Sep: "sep", Oct: "oct", Nov: "nov", Dec: "dic" };
  var WD = { Sunday: "domingo", Monday: "lunes", Tuesday: "martes", Wednesday: "miércoles", Thursday: "jueves", Friday: "viernes", Saturday: "sábado" };
  var WS = { Sun: "dom", Mon: "lun", Tue: "mar", Wed: "mié", Thu: "jue", Fri: "vie", Sat: "sáb" };
  var MEAL = { Breakfast: "Desayuno", Lunch: "Almuerzo", Dinner: "Cena", Snack: "Merienda", breakfast: "desayuno", lunch: "almuerzo", dinner: "cena", snack: "merienda", meal: "comida", Recipe: "Receta" };
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  var D = {};
  function add(s) { s.trim().split("\n").forEach(function (l) { var p = l.split("=>"); D[p[0].trim()] = p[1].trim(); }); }
  add(`
Skip to the content => Saltar al contenido
Today => Hoy
Calendar => Calendario
Shopping => Compras
Recipes => Recetas
About => Acerca de
A Year at the Table. Go to today => A Year at the Table. Ir a hoy
Sections => Secciones
Setting the table… => Poniendo la mesa…
This page needs JavaScript to show the meal plan. => Esta página necesita JavaScript para mostrar el plan de comidas.
A full year of breakfast, lunch, dinner and a snack, built around what is in season in North Carolina. => Un año entero de desayuno, almuerzo, cena y una merienda, según lo que está en temporada en Carolina del Norte.
Previous day => Día anterior
Next day => Día siguiente
Days of this week => Días de esta semana
Jump to today => Volver a hoy
This week’s shopping list => Lista de compras de la semana
Whole day cooked => Día completo cocinado
Mark the whole day cooked => Marcar todo el día como cocinado
Still loading => Cargando
This recipe is on its way. => Esta receta está en camino.
Swapped => Cambiada
Cooked => Cocinada
Cooked. Tap to undo => Cocinada. Toca para deshacer
Mark as cooked => Marcar como cocinada
calories being calculated => calorías en cálculo
Coming soon => Próximamente
First draft, being double-checked => Primer borrador, en revisión
Checked => Revisado
Try again => Intentar de nuevo
The connection may have dropped. Your ticks and swaps are safe. => Puede que se haya cortado la conexión. Tus marcas y cambios están a salvo.
The connection may have dropped. => Puede que se haya cortado la conexión.
This day isn’t written yet => Este día aún no está escrito
Browse the recipes written so far => Ver las recetas escritas hasta ahora
Its meals will show up here as soon as they are ready. => Sus comidas aparecerán aquí en cuanto estén listas.
Months you can open now: => Meses que ya puedes abrir:
Loading the day’s meals => Cargando las comidas del día
Loading the recipe… => Cargando la receta…
That recipe isn’t here => Esa receta no está aquí
It may have been renamed while the plan was being checked. Head back and pick another. => Puede que haya cambiado de nombre durante la revisión. Regresa y elige otra.
Back => Volver
Shopping list => Lista de compras
Swap this meal => Cambiar esta comida
Ingredients => Ingredientes
Cooking for => Cocinar para
Shopping for => Comprar para
to taste => al gusto
Method => Preparación
Tip => Consejo
Approximate, from USDA data. => Aproximado, con datos del USDA.
Calories and protein for this recipe are still being calculated from USDA data. => Las calorías y proteínas de esta receta aún se están calculando con datos del USDA.
Close => Cerrar
Copy the list => Copiar la lista
Copying didn’t work here. Select the text below and copy it. => No se pudo copiar. Selecciona el texto de abajo y cópialo.
Shopping list as text => Lista de compras como texto
Loading more months… => Cargando más meses…
Type in the box to search every month. => Escribe en el cuadro para buscar en todos los meses.
From other months => De otros meses
Year => Año
365 days, four meals a day => 365 días, cuatro comidas al día
The year => El año
full day cooked => día completo cocinado
full days cooked => días completos cocinados
Has a swap => Tiene un cambio
Not written yet => Sin escribir
full day => día completo
full days => días completos
cooked => cocinados
Meals on the way => Comidas en camino
not cooked yet => sin cocinar
some meals cooked => algunas comidas cocinadas
whole day cooked => día completo cocinado
In season in North Carolina => En temporada en Carolina del Norte
Earlier => Anterior
Later => Siguiente
Previous week => Semana anterior
Next week => Semana siguiente
Shopping list · Sunday to Saturday => Lista de compras · de domingo a sábado
Copy list => Copiar lista
Adding up the week… => Sumando la semana…
Nothing to shop for yet => Aún no hay nada que comprar
This week’s meals are still being written. Try another week. => Las comidas de esta semana aún se están escribiendo. Prueba otra semana.
Part of this week didn’t load, so the list may be short. => Parte de la semana no cargó, así que la lista puede estar incompleta.
thing => cosa
things => cosas
in the basket => en la canasta
a little => un poco
Check your pantry => Revisa tu despensa
Staples this week’s recipes use. No amounts here, just a quick look before you go. => Básicos que usan las recetas de la semana. Sin cantidades, solo un vistazo antes de salir.
What this week cooks => Qué se cocina esta semana
not written yet => aún sin escribir
Amounts are rounded up to what a store sells, after your swaps. Fresh herbs and other seasonings used in small amounts show as “a little”. => Las cantidades se redondean a lo que vende la tienda, ya con tus cambios. Las hierbas frescas y otros condimentos en poca cantidad aparecen como “un poco”.
Every recipe in the plan => Todas las recetas del plan
Search recipes => Buscar recetas
Search by name, ingredient or cuisine => Busca por nombre, ingrediente o cocina
Meal => Comida
All meals => Todas
Main protein => Proteína principal
Any => Cualquiera
30 minutes or less => 30 minutos o menos
Tags => Etiquetas
Loading recipes… => Cargando recetas…
No recipes yet => Aún no hay recetas
The first month is still being written. Recipes will fill in here as each month arrives. => El primer mes aún se está escribiendo. Las recetas aparecerán aquí mes a mes.
Nothing matches => No hay resultados
Try fewer filters or a different word. => Prueba con menos filtros u otra palabra.
Clear filters => Quitar filtros
Undo => Deshacer
Swap undone. => Cambio deshecho.
List copied. Ticked items are left out. => Lista copiada. No incluye lo ya marcado.
Day cleared. => Día borrado.
Whole day marked as cooked. => Día completo marcado como cocinado.
Saved to your account => Guardado en tu cuenta
Your ticks, swaps, shopping ticks and household size are saved privately to your account, so they follow you to your other devices. => Tus marcas, cambios, compras marcadas y número de personas se guardan de forma privada en tu cuenta y te siguen a tus otros dispositivos.
Connecting to your saved data => Conectando con tus datos guardados
Until it connects, changes are kept on this device. => Hasta que conecte, los cambios se guardan en este dispositivo.
Waiting for your saved data => Esperando tus datos guardados
Changes are kept on this device and sent once the connection is back. => Los cambios se guardan en este dispositivo y se envían cuando vuelva la conexión.
Saved on this device => Guardado en este dispositivo
Your ticks, swaps, shopping ticks and household size are kept in this browser. => Tus marcas, cambios, compras marcadas y número de personas se guardan en este navegador.
Your saved data can't be reached right now. Changes are kept on this device and will be sent when it is back. => Ahora no se puede acceder a tus datos guardados. Los cambios se quedan en este dispositivo y se enviarán cuando vuelva.
The saved data for this page is full, so new changes stay on this device. => Los datos guardados de esta página están llenos; los cambios nuevos se quedan en este dispositivo.
Changes can't be saved to your account from this view, so they stay on this device. => Desde esta vista no se puede guardar en tu cuenta; los cambios se quedan en este dispositivo.
Your saved data can't be reached yet. This device's copy is shown. => Aún no se puede acceder a tus datos guardados. Se muestra la copia de este dispositivo.
Your saved data can't be reached yet. This device's copy is shown and may be out of date. => Aún no se puede acceder a tus datos guardados. Se muestra la copia de este dispositivo y puede estar desactualizada.
How it works => Cómo funciona
About this plan => Acerca de este plan
A year of breakfast, lunch, dinner and a snack for adults aged 27 to 49 who cook at home in North Carolina. The aim is food you look forward to that also happens to be very good for you. => Un año de desayunos, almuerzos, cenas y meriendas para adultos de 27 a 49 años que cocinan en casa en Carolina del Norte. La idea es comida que se antoje y que además te haga mucho bien.
This is general healthy eating for adults, not medical or weight-loss advice. If you have a health condition or a food allergy, check with a doctor or registered dietitian. => Esto es alimentación saludable general para adultos, no un consejo médico ni para bajar de peso. Si tienes un problema de salud o una alergia alimentaria, consulta a un médico o a un dietista registrado.
How the plan is built => Cómo se arma el plan
These are the rules every month is written to. They are this plan’s own way of applying the sources below, not statements made by any of the sources. A month marked as a first draft is still being checked against them. => Estas son las reglas con las que se escribe cada mes. Son la forma en que este plan aplica las fuentes de abajo, no afirmaciones de esas fuentes. Un mes marcado como primer borrador aún se está revisando.
The day it is built around => El día de referencia
One person’s day aims for about 1,800 to 2,200 calories and about 90 to 120 grams of protein. Breakfast aims for 350 to 500 calories, lunch 450 to 650, dinner 550 to 750 and the snack 150 to 300. => El día de una persona apunta a unas 1,800 a 2,200 calorías y unos 90 a 120 gramos de proteína. El desayuno apunta a 350 a 500 calorías, el almuerzo a 450 a 650, la cena a 550 a 750 y la merienda a 150 a 300.
Every day => Cada día
At least three servings of vegetables and about two of fruit, two to four servings of whole grains, dairy or a swap most days, and a real protein source at every meal. Most recipes have no added sugar, and none has more than about two teaspoons a serving. Cooking is in olive oil by default, with no deep-frying. => Al menos tres porciones de verduras y unas dos de fruta, dos a cuatro de cereales integrales, lácteos o un sustituto casi todos los días y una fuente real de proteína en cada comida. La mayoría de las recetas no llevan azúcar añadida y ninguna pasa de unas dos cucharaditas por porción. Se cocina con aceite de oliva por defecto y sin freír en abundante aceite.
Every week => Cada semana
Fish or seafood at two or more lunches or dinners, at least one of them a fatty fish such as salmon, sardines, trout or mackerel. Beans, lentils, chickpeas, tofu or tempeh as the main protein at three or more meals. Red meat as the dinner main at most twice, and processed meat at most once, in small amounts. => Pescado o mariscos en dos o más almuerzos o cenas, al menos uno de pescado graso como salmón, sardinas, trucha o caballa. Frijoles, lentejas, garbanzos, tofu o tempeh como proteína principal en tres o más comidas. Carne roja como plato principal de la cena como máximo dos veces, y carne procesada como máximo una vez, en poca cantidad.
Variety => Variedad
No two dinners in a row share a main protein, and lunch and dinner on the same day never do. A dinner comes around at most twice in a month, at least ten days apart. At least two thirds of the produce comes from that month’s North Carolina in-season list. => Dos cenas seguidas no repiten proteína principal, y el almuerzo y la cena del mismo día tampoco. Una cena aparece como máximo dos veces al mes, con al menos diez días de diferencia. Al menos dos tercios de las frutas y verduras salen de la lista de temporada de Carolina del Norte de ese mes.
Taste => Sabor
Every savory recipe builds flavor on purpose: something browned, an acid at the end, fresh herbs or a spice blend, and a contrast of textures. Real dishes people cook at home, with honest names. => Cada receta salada construye el sabor a propósito: algo dorado, un toque ácido al final, hierbas frescas o una mezcla de especias y un contraste de texturas. Platos reales que se cocinan en casa, con nombres honestos.
Practical => Práctico
Every recipe serves two and scales to one or four. At least 70 percent of dinners take 40 minutes or less and none takes over 90. Ingredients come from a regular North Carolina grocery store. => Cada receta es para dos y se ajusta a una o cuatro personas. Al menos el 70 por ciento de las cenas toman 40 minutos o menos y ninguna pasa de 90. Los ingredientes son de un supermercado común de Carolina del Norte.
Calories and protein => Calorías y proteínas
Calories and protein are approximate. They are calculated from USDA FoodData Central values per 100 g of each ingredient. Salt, spices, fresh herbs, vinegar, broth, lemon and lime juice and other small-amount seasonings are not counted. Sodium is not calculated. => Las calorías y proteínas son aproximadas. Se calculan con los valores por 100 g de USDA FoodData Central para cada ingrediente. No se cuentan la sal, las especias, las hierbas frescas, el vinagre, el caldo, el jugo de limón o lima ni otros condimentos en poca cantidad. No se calcula el sodio.
While a recipe’s numbers are still being worked out, the page says so and shows no number at all. => Mientras los números de una receta se están calculando, la página lo dice y no muestra ninguno.
Sources => Fuentes
The eating pattern the plan follows: vegetables, fruit, whole grains, dairy, protein, and little added sugar. => El patrón de alimentación que sigue el plan: verduras, fruta, cereales integrales, lácteos, proteína y poca azúcar añadida.
What counts as one serving of each food group. => Qué cuenta como una porción de cada grupo de alimentos.
Fish twice a week, especially fatty fish. => Pescado dos veces por semana, sobre todo pescado graso.
The calorie and protein values for each ingredient. => Los valores de calorías y proteínas de cada ingrediente.
The safe cooking temperatures used in the recipe steps. => Las temperaturas seguras de cocción usadas en las recetas.
The month by month lists of North Carolina produce. => Las listas mes a mes de productos de Carolina del Norte.
A second look at what grows when in North Carolina. => Una segunda mirada a lo que crece y cuándo en Carolina del Norte.
Your ticks and swaps => Tus marcas y cambios
Image credits => Créditos de imagen
The food and month illustrations were drawn for this page. => Las ilustraciones de la comida y de los meses se dibujaron para esta página.
Photographs: => Fotografías:
The plan didn’t load => El plan no cargó
Poultry => Ave
Fish => Pescado
Shellfish => Mariscos
Beef => Res
Pork => Cerdo
Lamb => Cordero
Eggs => Huevos
Beans and lentils => Frijoles y lentejas
Tofu and soy => Tofu y soya
Dairy => Lácteos
Nuts => Frutos secos
No main protein => Sin proteína principal
Produce => Frutas y verduras
Meat => Carnes
Seafood => Pescados y mariscos
Dairy and chilled => Lácteos y refrigerados
Bakery => Panadería
Grains and dry goods => Granos y productos secos
Canned and jarred => Enlatados y en frasco
Frozen => Congelados
Nuts and dried fruit => Frutos secos y fruta seca
Pantry => Despensa
Spices => Especias
Other => Otros
vegetarian => vegetariana
quick => rápida
dairy-free => sin lácteos
packable => para llevar
gluten-free => sin gluten
make-ahead => se prepara antes
comfort => reconfortante
no-cook => sin cocción
vegan => vegana
one-pan => una sartén
spicy => picante
freezer-friendly => se congela bien
batch => en cantidad
holiday => festiva
grill => a la parrilla
sheet-pan => en bandeja
light => ligera
slow-cook => cocción lenta
Appalachian => Apalache
Southern => Sureña
Korean => Coreana
American => Estadounidense
Italian => Italiana
Indian => India
Mexican => Mexicana
Indian-inspired => Inspiración india
French => Francesa
Asian => Asiática
Japanese => Japonesa
Greek => Griega
Lowcountry => Lowcountry
Irish => Irlandesa
Carolina => De Carolina
Middle Eastern => Medio Oriente
Vietnamese => Vietnamita
Thai => Tailandesa
Spanish => Española
Provençal => Provenzal
Mediterranean => Mediterránea
Thai-inspired => Inspiración tailandesa
Turkish => Turca
Levantine => Levantina
Lebanese => Libanesa
Jamaican => Jamaicana
Cuban => Cubana
Tex-Mex => Tex-Mex
Cantonese => Cantonesa
Moroccan => Marroquí
Tunisian => Tunecina
Sichuan => Sichuanesa
Chinese => China
Swiss => Suiza
Eastern European => Europa del Este
German => Alemana
Ukrainian => Ucraniana
Polish => Polaca
Hungarian => Húngara
Alpine => Alpina
Austrian => Austriaca
Persian => Persa
Scandinavian => Escandinava
apples => manzanas
bok choy => bok choy
Brussels sprouts => coles de Bruselas
carrots => zanahorias
celery root => apio nabo
peanuts => cacahuates
rutabaga => colinabo
spinach => espinacas
sweet potatoes => camotes
leafy greens => verduras de hoja
arugula => arúgula
asparagus => espárragos
beets => betabeles
broccoli => brócoli
cabbage => repollo
collards => berzas
green onions => cebollines
greenhouse tomatoes => tomates de invernadero
herbs => hierbas
kale => kale
lettuce => lechuga
mushrooms => champiñones
mustard greens => hojas de mostaza
radishes => rábanos
yellow squash => calabacita amarilla
strawberries => fresas
Swiss chard => acelgas
turnips => nabos
blueberries => arándanos azules
green peas => chícharos
hot peppers => chiles picantes
snow peas => tirabeques
zucchini => calabacín
blackberries => moras
corn => maíz
cucumbers => pepinos
eggplant => berenjena
garlic => ajo
green beans => ejotes
green peppers => pimientos verdes
honeydew => melón verde
kohlrabi => colirrábano
peaches => duraznos
plums => ciruelas
squash => calabaza
watermelon => sandía
white potatoes => papas blancas
butter beans => habas blancas
cantaloupe => melón cantalupo
field peas => frijoles de campo
okra => okra
raspberries => frambuesas
spring onions => cebollas tiernas
tomatoes => tomates
figs => higos
grapes => uvas
pears => peras
pumpkins => calabazas
cauliflower => coliflor
spaghetti squash => calabaza espagueti
winter squash => calabaza de invierno
pecans => nueces pecanas
`);

  add(`
Asian-inspired => Inspiración asiática
Barbecue => Parrillada
Cajun => Cajún
Chinese-American => Chino-estadounidense
Cincinnati-style => Estilo Cincinnati
Filipino-inspired => Inspiración filipina
German-inspired => Inspiración alemana
Jamaican-inspired => Inspiración jamaicana
Japanese-inspired => Inspiración japonesa
Korean-inspired => Inspiración coreana
Moroccan-inspired => Inspiración marroquí
Oklahoma-style => Estilo Oklahoma
Peruvian => Peruana
Puerto Rican-inspired => Inspiración puertorriqueña
Turkish-inspired => Inspiración turca
Vietnamese-inspired => Inspiración vietnamita
West African-inspired => Inspiración de África Occidental
First draft => Primer borrador
How this plan is put together. => Cómo está armado este plan.
A year of breakfast, lunch, dinner and a snack from ordinary, low-cost groceries. Each month has a lead flavor, mixed with dishes from other kitchens. => Un año de desayuno, almuerzo, cena y merienda con despensa común y barata. Cada mes tiene un sabor principal, mezclado con platos de otras cocinas.
Everyday food => Comida de todos los días
Chicken, ground beef and some steak, with eggs, beans, rice, pasta, potatoes and bread. Ingredients are ordinary grocery-store items. Store prices have not been checked. => Pollo, carne molida y un poco de bistec, con huevos, frijoles, arroz, pasta, papas y pan. Son ingredientes comunes del supermercado. No se han revisado los precios.
A lead flavor each month => Un sabor principal cada mes
About a third of a month’s lunches and dinners share one flavor. The rest come from other kitchens, using mostly the same groceries. => Cerca de un tercio de los almuerzos y cenas del mes comparte un sabor. El resto viene de otras cocinas y usa casi la misma despensa.
Where the newer ideas came from => De dónde salieron las ideas nuevas
These pages inspired 30 of the dishes. The recipes in this plan are its own versions and have not been tested. => Estas páginas inspiraron 30 de los platos. Las recetas de este plan son versiones propias y no se han probado.
The week => La semana
Most weeks of dinners follow a simple pattern: three chicken nights, two ground beef, one steak and one other. => Casi todas las semanas de cenas siguen un patrón sencillo: tres noches de pollo, dos de carne molida, una de bistec y una de otra cosa.
Every recipe serves two and scales to one or four. There are 40 breakfasts, and each shows up in three months. Snacks come from one short list used all year. => Cada receta rinde dos porciones y se ajusta a una o cuatro. Hay 40 desayunos y cada uno aparece en tres meses. Las meriendas salen de una lista corta que se usa todo el año.
`);

  var THEMES = [
 [
  "Comida de fonda, con escala en Perú y África Occidental",
  "Enero empieza con comida de fonda más ligera: wraps de bistec estilo Filadelfia, sándwiches calientes de atún y ollas grandes de sopa. Cerca de un tercio de los almuerzos y cenas lleva este sabor. El resto viene de otras cocinas. Nuevo este mes: lomo saltado y guiso de pollo y cacahuate estilo África Occidental."
 ],
 [
  "Sabor de Luisiana, con Cuba y Líbano",
  "Febrero empieza con la cocina de Luisiana: pimientos, cebolla, especias ahumadas y mucho arroz. Cerca de un tercio de los almuerzos y cenas lleva este sabor. El resto viene de otras cocinas. Nuevo este mes: picadillo cubano y lentejas con arroz y cebolla dorada."
 ],
 [
  "Comida para llevar, y más allá",
  "Marzo empieza con comida para llevar hecha en casa: fideos, pollo a la naranja y wraps crujientes con jengibre y ajo. Cerca de un tercio de los almuerzos y cenas lleva este sabor. El resto viene de otras cocinas. Nuevo este mes: carne con albahaca estilo tailandés y tazones japoneses de carne y cebolla."
 ],
 [
  "Favoritos italoamericanos con especias cálidas",
  "Abril empieza con salsa roja y más verduras: pollo a la parmesana, minestrone y calabacitas rellenas. Cerca de un tercio de los almuerzos y cenas lleva este sabor. El resto viene de otras cocinas. Nuevo este mes: pollo shawarma en bandeja y frijoles blancos estilo pizza."
 ],
 [
  "Platos griegos, pitas crujientes y limón",
  "Mayo empieza con limón, ajo, orégano y salsa fresca de yogur. Cerca de un tercio de los almuerzos y cenas lleva este sabor. El resto viene de otras cocinas. Nuevo este mes: pitas crujientes rellenas de carne y bistec salteado con limón, de inspiración vietnamita."
 ],
 [
  "Parrillada con toque del Caribe",
  "Junio empieza con comida de parrillada: especias ahumadas, ensaladas de col y maíz, a la parrilla o en sartén. Cerca de un tercio de los almuerzos y cenas lleva este sabor. El resto viene de otras cocinas. Nuevo este mes: pollo estilo jerk con camote y una ensalada de frijoles para preparar antes."
 ],
 [
  "Verano de hamburguesas, de costa a costa",
  "Julio empieza con hamburguesas, pollo crujiente y guarniciones frescas. Cerca de un tercio de los almuerzos y cenas lleva este sabor. El resto viene de otras cocinas. Nuevo este mes: hamburguesas de cebolla estilo Oklahoma y fritas cubanas."
 ],
 [
  "Tex-Mex bien crujiente",
  "Agosto empieza con Tex-Mex: enchiladas, quesadillas y burritos que también sirven para el almuerzo. Cerca de un tercio de los almuerzos y cenas lleva este sabor. El resto viene de otras cocinas. Nuevo este mes: wraps crujientes a la sartén y ensalada de arroz crujiente con pollo."
 ],
 [
  "Sabor coreano, dulce y picante",
  "Septiembre empieza con gochujang, soya, ajo y jengibre: tazones de carne, pollo en salsa y repollo crujiente. Cerca de un tercio de los almuerzos y cenas lleva este sabor. El resto viene de otras cocinas. Nuevo este mes: tazones de carne y camote con miel picante y tortitas crujientes de repollo."
 ],
 [
  "Curris de inspiración india y especias cálidas",
  "Octubre empieza con curry, garam masala, jengibre y ajo. Cerca de un tercio de los almuerzos y cenas lleva este sabor. El resto viene de otras cocinas. Nuevo este mes: tazones de albóndigas estilo banh mi y cuscús con pollo estilo marroquí."
 ],
 [
  "Cocina de domingo del Sur y clásicos de una olla",
  "Noviembre empieza con comida sureña más ligera: pollo en salsa, pan de maíz, repollo y verduras. Cerca de un tercio de los almuerzos y cenas lleva este sabor. El resto viene de otras cocinas. Nuevo este mes: tacos aplastados de pollo César y arroz con pollo."
 ],
 [
  "Comida de taberna alemana y guisos lentos",
  "Diciembre empieza con comida de taberna en casa: milanesas crujientes, salsa café, repollo y mostaza. Cerca de un tercio de los almuerzos y cenas lleva este sabor. El resto viene de otras cocinas. Nuevo este mes: chili estilo Cincinnati con espagueti y pollo adobo estilo filipino."
 ]
];

  var ES_MONTHS = Object.keys(MO).map(function (k) { return MO[k]; });
  function mon(s) { return MO[s] || s; }
  function meal(s) { return MEAL[s] || s; }
  var MRE = Object.keys(MO).join("|"), MSRE = Object.keys(MS).join("|"), WRE = Object.keys(WD).join("|"), WSRE = Object.keys(WS).join("|");
  var MEALRE = "Breakfast|Lunch|Dinner|Snack|breakfast|lunch|dinner|snack|meal";
  function R(src) { return new RegExp("^(?:" + src + ")$"); }
  function n1(n, one, many) { return n === "1" ? one : many; }

  var RULES = [
    [/^(\d[\d \/½¼¾⅓⅔⅛⅜⅝⅞]*|[½¼¾⅓⅔⅛⅜⅝⅞]) (cups?|bunch(?:es)?|heads?|each|packs?|stalks?|ears?|pints?|melons?|crowns?|slices?|sticks?|jars?|bottles?|box(?:es)?|tins?|tubs?|pieces?|half-pints?|bulbs?)$/, function (m) { return m[1] + " " + unit(m[2], /^(1|[½¼¾⅓⅔⅛⅜⅝⅞])$/.test(m[1])); }],
    [/^(\d+) × ([\d.]+)-(oz|lb|inch) (boxe?s?|containers?|bags?|tubs?|bottles?|jars?|packs?|cans?|blocks?|canisters?|pieces?|tins?|bars?|cartons?|cups?)$/, function (m) { return m[1] + " " + unit(m[4], m[1] === "1") + " de " + m[2] + " " + (m[3] === "inch" ? "pulgadas" : m[3]); }],
    [R("(" + WRE + "), (" + MRE + ") (\\d+)\\. (.*)"), function (m) { return cap(WD[m[1]]) + ", " + m[3] + " de " + MO[m[2]] + ". " + m[4].split(/\. (?=[a-z\d]|all |nothing |Not |Dinner)/).map(function (p) { return T(p.replace(/\.$/, "")); }).join(". "); }],
    [/^Dinner: (.*)$/, function (m) { return "Cena: " + m[1]; }],
    [R("(" + MRE + ") (\\d{4})\\. ([^.]*)(\\. .*)?"), function (m) { return cap(MO[m[1]]) + " " + m[2] + ". " + T(m[3]) + (m[4] || ""); }],
    [/^(\d+) recipes, (\d+) days? planned\. Tap a day to open it\.$/, function (m) { return m[1] + " recetas, " + m[2] + " días planeados. Toca un día para abrirlo."; }],
    [R("(" + MRE + ")’s meals are still being written\\. The dates work already, so you can look ahead\\."), function (m) { return "Las comidas de " + MO[m[1]] + " aún se están escribiendo. Las fechas ya funcionan."; }],
    [R("Loading (" + MRE + ")…"), function (m) { return "Cargando " + MO[m[1]] + "…"; }],
    [R("(" + WRE + "), (" + MRE + ") (\\d+)"), function (m) { return cap(WD[m[1]]) + ", " + m[3] + " de " + MO[m[2]]; }],
    [R("(" + WRE + "), (" + MRE + ") (\\d+), (.*)"), function (m) { return cap(WD[m[1]]) + ", " + m[3] + " de " + MO[m[2]] + ", " + T(m[4]); }],
    [R("(" + WSRE + "), (" + MSRE + ") (\\d+)"), function (m) { return WS[m[1]] + " " + m[3] + " " + MS[m[2]]; }],
    [R("(" + MSRE + ") (\\d+) to (\\d+)"), function (m) { return m[2] + " al " + m[3] + " " + MS[m[1]]; }],
    [R("(" + MSRE + ") (\\d+) to (" + MSRE + ") (\\d+)"), function (m) { return m[2] + " " + MS[m[1]] + " al " + m[4] + " " + MS[m[3]]; }],
    [R("(" + MRE + ")"), function (m) { return cap(MO[m[1]]); }],
    [R("(" + WSRE + ")"), function (m) { return cap(WS[m[1]]); }],
    [R("(" + MEALRE + ")"), function (m) { return MEAL[m[1]]; }],
    [R("From (" + MRE + ")"), function (m) { return "De " + MO[m[1]]; }],
    [R("(" + MRE + ") is a first draft\\. These recipes have not been cooked or tested\\."), function (m) { return cap(MO[m[1]]) + " es un primer borrador. Estas recetas no se han cocinado ni probado."; }],
    [R("(" + MRE + ") didn’t load"), function (m) { return cap(MO[m[1]]) + " no cargó"; }],
    [R("(" + MRE + ") is still being written\\."), function (m) { return cap(MO[m[1]]) + " aún se está escribiendo."; }],
    [R("(" + MRE + ") is still being written"), function (m) { return cap(MO[m[1]]) + " aún se está escribiendo"; }],
    [R("(" + MRE + ") is still being filled in\\. (\\d+) of its days are ready so far\\."), function (m) { return cap(MO[m[1]]) + " aún se está completando. Hay " + m[2] + " días listos."; }],
    [R("(" + MRE + ") has (\\d+) recipes written so far\\. Its day-by-day plan comes next\\."), function (m) { return cap(MO[m[1]]) + " tiene " + m[2] + " recetas escritas. Falta el plan día por día."; }],
    [/^About ([\d,]+) kcal and ([\d,]+) g protein( per serving\.)?$/, function (m) { return "Unas " + m[1] + " kcal y " + m[2] + " g de proteína" + (m[3] ? " por porción." : ""); }],
    [/^for the day, per person\. Approximate, from USDA data\.$/, function () { return "en el día, por persona. Aproximado, con datos del USDA."; }],
    [/^about ([\d,]+) kcal$/, function (m) { return "unas " + m[1] + " kcal"; }],
    [/^([\d,]+) g protein$/, function (m) { return m[1] + " g de proteína"; }],
    [/^(\d+) minutes$/, function (m) { return m[1] + " minutos"; }],
    [/^Makes (\d+) servings?$/, function (m) { return "Rinde " + m[1] + " " + n1(m[1], "porción", "porciones"); }],
    [/^Notes in brackets and the amounts in the method are written for (\d+)\. Go by the bold amounts in this list\.$/, function (m) { return "Las notas entre paréntesis y las cantidades de la preparación son para " + m[1] + ". Usa las cantidades en negrita de esta lista."; }],
    [R("Cooked on (.*)"), function (m) { return "Cocinada el " + T(m[1]); }],
    [R("This is (" + MEALRE + ") on (.*)\\."), function (m) { return "Es la receta de " + meal(m[1]) + " del " + T(m[2]) + "."; }],
    [R("Swap this in for (" + MEALRE + ") on (.*)"), function (m) { return "Usarla como " + meal(m[1]) + " del " + T(m[2]); }],
    [R("(" + MEALRE + "): (.*)\\. Open the recipe"), function (m) { return meal(m[1]) + ": " + m[2] + ". Abrir la receta"; }],
    [R("Mark (" + MEALRE + ") as cooked"), function (m) { return "Marcar " + meal(m[1]) + " como cocinado"; }],
    [R("Swap this (" + MEALRE + ")"), function (m) { return "Cambiar: " + meal(m[1]); }],
    [R("Search (" + MEALRE + ") recipes"), function (m) { return "Buscar recetas de " + meal(m[1]); }],
    [R("Go back to the planned (" + MEALRE + ")(: .*)?"), function (m) { return "Volver a lo planeado (" + meal(m[1]) + ")" + (m[2] || ""); }],
    [R("No other (" + MEALRE + ") recipes are ready for this month yet\\."), function (m) { return "Aún no hay otras recetas de " + meal(m[1]) + " este mes."; }],
    [/^Nothing matches “(.*)” in the months loaded so far\.$/, function (m) { return "Nada coincide con “" + m[1] + "” en los meses cargados."; }],
    [/^Showing the first 40\. Keep typing to narrow it down\.$/, function () { return "Se muestran las primeras 40. Sigue escribiendo para afinar."; }],
    [/^Search every month \((\d+) more to load\)$/, function (m) { return "Buscar en todos los meses (faltan " + m[1] + ")"; }],
    [/^Now:$/, function () { return "Ahora:"; }],
    [/^(meal|meals) cooked in (\d+)$/, function (m) { return n1(m[1] === "meal" ? "1" : "2", "comida cocinada", "comidas cocinadas") + " en " + m[2]; }],
    [/^(\d+) recipes? written so far$/, function (m) { return m[1] + " recetas escritas"; }],
    [/^The plan is being written right now\. (.*)$/, function (m) { return "El plan se está escribiendo. " + m[1].replace(/(\d+) of 12 months ha(?:s|ve) meals so far\./, "$1 de 12 meses ya tienen comidas.").replace("The first months will appear here shortly.", "Los primeros meses aparecerán pronto."); }],
    [/^All four meals cooked$/i, function () { return "las cuatro comidas cocinadas"; }],
    [/^nothing cooked yet$/, function () { return "nada cocinado aún"; }],
    [/^(\d) of 4 meals cooked$/, function (m) { return m[1] + " de 4 comidas cocinadas"; }],
    [/^(?:(things?) )?to buy for (\d+) meals$/, function (m) { return (m[1] ? (m[1] === "thing" ? "cosa " : "cosas ") : "") + "por comprar para " + m[2] + " comidas"; }],
    [/^(\d+) days? of this week (?:isn’t|aren’t) written yet, so this list covers (\d+) days?\.$/, function (m) { return "Faltan " + m[1] + " días de esta semana, así que la lista cubre " + m[2] + "."; }],
    [/^([\d,]+)(?: of ([\d,]+))? recipes? from (\d+) months?(?: \(loading (\d+) more\))?$/, function (m) { return m[1] + (m[2] ? " de " + m[2] : "") + " recetas de " + m[3] + " " + n1(m[3], "mes", "meses") + (m[4] ? " (cargando " + m[4] + " más)" : ""); }],
    [/^Show (\d+) more$/, function (m) { return "Ver " + m[1] + " más"; }],
    [/^All twelve months have meals(.*)$/, function (m) { return "Los doce meses tienen comidas" + tail(m[1]); }],
    [/^(\d+) of 12 months have meals so far(.*)$/, function (m) { return m[1] + " de 12 meses tienen comidas" + tail(m[2]); }],
    [/^Photo: (.*)$/, function (m) { return "Foto: " + m[1]; }],
    [R("(" + MEALRE + ") on (.*) is now (.*)\\."), function (m) { return cap(meal(m[1])) + " del " + T(m[2]) + " ahora es " + (m[3] === "your pick" ? "tu elección" : m[3]) + "."; }],
    [R("Back to the planned (" + MEALRE + ") on (.*)\\."), function (m) { return "De vuelta a lo planeado (" + meal(m[1]) + ") del " + T(m[2]) + "."; }],
    [/^Shopping list, (.*) \(cooking for (\d+)\)$/, function (m) { return "Lista de compras, " + T(m[1]) + " (para " + m[2] + ")"; }]
  ];
  var UNITS = { bulb: "bulbo|bulbos", cup: "taza|tazas", bunch: "manojo|manojos", head: "cabeza|cabezas", each: "pieza|piezas", pack: "paquete|paquetes", stalk: "tallo|tallos", ear: "mazorca|mazorcas", pint: "pinta|pintas", melon: "melón|melones", crown: "cabeza|cabezas", slice: "rebanada|rebanadas", stick: "barra|barras", jar: "frasco|frascos", bottle: "botella|botellas", box: "caja|cajas", tin: "lata|latas", can: "lata|latas", tub: "envase|envases", container: "envase|envases", piece: "trozo|trozos", "half-pint": "media pinta|medias pintas", bag: "bolsa|bolsas", block: "bloque|bloques", canister: "bote|botes", bar: "barra|barras", carton: "cartón|cartones" };
  function unit(u, one) {
    var k = UNITS[u] ? u : u.replace(/(ch|x)es$/, "$1").replace(/s$/, "");
    if (k === "boxe") k = "box";
    var p = (UNITS[k] || (u + "|" + u)).split("|");
    return p[one ? 0 : 1];
  }
  function tail(s) {
    var p = /^(?:, and (\d+) ha(?:s|ve) been double-checked)?\.(?: Last updated (.*)\.)?$/.exec(s);
    if (!p) return s;
    var when = "";
    if (p[2]) when = " Actualizado: " + p[2].replace(new RegExp("(" + MRE + ") (\\d+), (\\d+) at"), function (a, mo, d, y) { return d + " de " + MO[mo] + " de " + y + ", a las"; }) + ".";
    return (p[1] ? " y " + p[1] + " ya están revisados" : "") + "." + when;
  }

  /* One English string to Spanish. Anything unknown (recipe names, already Spanish text) comes back as it is. */
  function T(s) {
    var lead = /^\s*/.exec(s)[0], end = /\s*$/.exec(s)[0];
    var t = String(s).trim();
    if (!t) return s;
    if (Object.prototype.hasOwnProperty.call(D, t)) return lead + D[t] + end;
    for (var i = 0; i < RULES.length; i++) { var m = RULES[i][0].exec(t); if (m) return lead + RULES[i][1](m) + end; }
    if (t.slice(-1) === "." && Object.prototype.hasOwnProperty.call(D, t.slice(0, -1))) return lead + D[t.slice(0, -1)] + "." + end;
    if (t.indexOf("·") >= 0) return lead + t.split(/\s*·\s*/).map(T).join(" · ").replace(/^ /, "") + end;
    if (t === t.toUpperCase()) {
      for (var k in D) if (k.toUpperCase() === t) return lead + D[k].toUpperCase() + end;
    }
    return s;
  }

  function textBlock(text) {
    return String(text).split("\n").map(function (l) {
      if (l.charAt(0) !== "-") return T(l);
      var i = l.lastIndexOf(": ");
      return i < 0 ? l : l.slice(0, i + 2) + T(l.slice(i + 2));
    }).join("\n");
  }

  /* ---------- the page ---------- */
  var ATTRS = ["aria-label", "placeholder", "title"];
  var observer = null;
  function walk(node) {
    if (node.nodeType === 3) {
      var v = node.nodeValue;
      if (node.__es === v) return;
      var out = T(v);
      if (out !== v) { node.__en = v; node.__es = out; node.nodeValue = out; }
      return;
    }
    if (node.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA|svg)$/.test(node.nodeName) || node.hasAttribute("data-nolang")) return;
    ATTRS.forEach(function (a) {
      var v = node.getAttribute(a);
      if (!v || (node.__attr && node.__attr[a] && node.__attr[a].es === v)) return;
      var out = T(v);
      if (out !== v) { (node.__attr = node.__attr || {})[a] = { en: v, es: out }; node.setAttribute(a, out); }
    });
    for (var c = node.firstChild; c; c = c.nextSibling) walk(c);
  }
  function unwalk(node) {
    if (node.nodeType === 3) { if (node.__es === node.nodeValue) node.nodeValue = node.__en; return; }
    if (node.nodeType !== 1) return;
    if (node.__attr) Object.keys(node.__attr).forEach(function (a) { if (node.getAttribute(a) === node.__attr[a].es) node.setAttribute(a, node.__attr[a].en); });
    for (var c = node.firstChild; c; c = c.nextSibling) unwalk(c);
  }
  function watch() {
    if (!observer && root.MutationObserver) observer = new root.MutationObserver(function () { observer.disconnect(); walk(doc.body); observe(); });
    walk(doc.body);
    observe();
  }
  function observe() { if (observer) observer.observe(doc.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS }); }

  var listeners = [];
  function paintButton() {
    var b = doc.getElementById("langbtn");
    if (!b) return;
    b.textContent = lang === "es" ? "English" : "Español";
    b.setAttribute("lang", lang === "es" ? "en" : "es");
    b.setAttribute("aria-label", lang === "es" ? "Switch to English" : "Cambiar a español");
  }
  function set(next) {
    if (next !== "es" && next !== "en") return;
    lang = next;
    try { root.localStorage.setItem(KEY, lang); } catch (e) { /* this visit only */ }
    doc.documentElement.lang = lang;
    if (lang === "es") watch();
    else { if (observer) observer.disconnect(); unwalk(doc.body); }
    paintButton();
    listeners.forEach(function (fn) { fn(lang); });
  }

  var api = {
    lang: function () { return lang; },
    es: function () { return lang === "es"; },
    set: set,
    t: T,
    textBlock: textBlock,
    theme: function (n) { return THEMES[n - 1]; },
    onChange: function (fn) { listeners.push(fn); }
  };
  root.YT = root.YT || {};
  root.YT.i18n = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  if (doc && doc.getElementById && doc.body) {
    var btn = doc.getElementById("langbtn");
    if (btn) btn.addEventListener("click", function () { set(lang === "es" ? "en" : "es"); });
    paintButton();
    if (lang === "es") { doc.documentElement.lang = "es"; watch(); }
  }
})(typeof window !== "undefined" ? window : globalThis);
