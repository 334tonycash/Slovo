/* Gramatyka → Przymiotniki: forma pełna i krótka (karty z zajęć: teoria + ćwiczenie z imiesłowami). */
(function(){
const g=(q,a,pl,o)=>Object.assign({q,a:Array.isArray(a)?a:[a]},pl?{pl}:{},o?{opts:o}:{});
/* zdania z ćwiczenia: [tekst z {a|b} – poprawna forma pierwsza w parze, tłumaczenie] */
const KW=[
 ["Материалы, {помещённые|помещены} на сайте, были {удалены|удалённые}.","Materiały zamieszczone na stronie zostały usunięte."],
 ["В архивах {обнаружена|обнаруженная} хроника, {написанная|написана} во время этих событий.","W archiwach odnaleziono kronikę napisaną w czasie tych wydarzeń."],
 ["Материалы, {использованные|использованы} мною в диссертации, {указаны|указанные} в библиографии.","Materiały wykorzystane przeze mnie w rozprawie są wymienione w bibliografii."],
 ["Ещё более {сложны|сложные} вопросы, касающиеся современной международной обстановки.","Jeszcze bardziej złożone są kwestie dotyczące obecnej sytuacji międzynarodowej."],
 ["По-моему, небольшой анализ, {составленный|составлен} этим экспертом, очень {интересен|интересный}.","Moim zdaniem niewielka analiza sporządzona przez tego eksperta jest bardzo ciekawa."],
 ["{Изданная|Издана} в эмиграции новая книга этого деятеля, фрагмент которой {помещён|помещённый} в его соцсетях, {интересна|интересная} необычной трактовкой этих событий.","Nowa książka tego działacza wydana na emigracji, której fragment zamieszczono w jego mediach społecznościowych, jest ciekawa dzięki nietypowej interpretacji tych wydarzeń."],
 ["На эти лекции приходят только студенты, {заинтересованные|заинтересованы} экономическими взаимодействиями.","Na te wykłady przychodzą tylko studenci zainteresowani powiązaniami gospodarczymi."],
 ["Книга, {изданная|издана} небольшим тиражом, уже {распродана|распроданная}.","Książka wydana w małym nakładzie jest już wyprzedana."],
 ["В первом томе {помещена|помещённая} статья, в которой {изложены|изложенные} принципы расположения материала в этом учебнике.","W pierwszym tomie zamieszczono artykuł, w którym przedstawiono zasady układu materiału w tym podręczniku."],
 ["Всё {прекрасно|прекрасное}, но лишь одного я не понимаю.","Wszystko jest wspaniałe, tylko jednego nie rozumiem."],
 ["Ещё более {занимательны|занимательные} не {изданные|изданы} до сих пор материалы.","Jeszcze bardziej zajmujące są niewydane dotąd materiały."],
 ["Как ни {странно|странное} это звучит, это правда.","Choć to dziwnie brzmi, to prawda."],
 ["Его слова, {произнесённые|произнесены} на последней встрече, произвели на меня огромное впечатление.","Jego słowa wypowiedziane na ostatnim spotkaniu wywarły na mnie ogromne wrażenie."],
 ["В этом фильме хорошо {изображены|изображённые} события времён Великой Отечественной войны.","W tym filmie dobrze przedstawiono wydarzenia z czasów Wielkiej Wojny Ojczyźnianej."]];
const kwItems=[];KW.forEach(([s,pl])=>{const parts=[...s.matchAll(/\{([^|}]+)\|([^}]+)\}/g)];
  parts.forEach((m,k)=>{let j=0;const q=s.replace(/\{([^|}]+)\|([^}]+)\}/g,(x,a,b)=>j++===k?"___":a);kwItems.push(g(q,m[1],pl,[m[1],m[2]]))})});
/* tworzenie formy krótkiej: [pełna, m., ż., n., lm., polski] */
const KF=[["интересный","интересен","интересна","интересно","интересны","ciekawy"],["трудный","труден","трудна","трудно","трудны","trudny"],["полный","полон","полна","полно","полны","pełny"],
 ["умный","умён","умна","умно","умны","mądry"],["сильный","силён","сильна","сильно","сильны","silny"],["больной","болен","больна","больно","больны","chory"],
 ["лёгкий","лёгок","легка","легко","легки","łatwy, lekki"],["хороший","хорош","хороша","хорошо","хороши","dobry, ładny"],["красивый","красив","красива","красиво","красивы","piękny"],
 ["спокойный","спокоен","спокойна","спокойно","спокойны","spokojny"],["довольный","доволен","довольна","довольно","довольны","zadowolony"],["готовый","готов","готова","готово","готовы","gotowy"],
 ["маленький","мал","мала","мало","малы","mały"],["большой","велик","велика","велико","велики","duży (za duży)"],["длинный","длинен","длинна","длинно","длинны","długi"],
 ["счастливый","счастлив","счастлива","счастливо","счастливы","szczęśliwy"],["добрый","добр","добра","добро","добры","dobry"],["должный","должен","должна","должно","должны","powinien"]];
const LAB=["on","ona","ono","oni"];

Rosyjski.addTopic({group:"Gramatyka",sub:"Przymiotniki",id:"przkrot",ru:"Интересный – интересен",pl:"Forma pełna i krótka",added:"2026-11-23",
 desc:"kiedy forma pełna, a kiedy krótka – przymiotniki i imiesłowy bierne",
 theory:[
  {h:"Jak tworzy się formę krótką",blocks:[
   {p:"Odcinamy końcówkę pełnej formy i dodajemy: m. **–** (zero), ż. **-а**, n. **-о**, lm. **-ы/-и**. Forma krótka odmienia się tylko przez rodzaj i liczbę, nie przez przypadki – występuje zawsze jako **orzeczenie** (on jest jaki?)."},
   {tbl:{head:["pełna","krótka: on, ona, ono, oni"],ru:[0],rows:KF.slice(0,4).map(x=>[x[0],"[["+x.slice(1,5).join(", ")+"]]"])}},
   {rule:"Gdy temat kończy się na dwie spółgłoski, w formie męskiej pojawia się **е/о/ё**: [[интересный → интересен]], [[трудный → труден]], [[полный → полон]], [[лёгкий → лёгок]], [[сильный → силён]]. Wyjątki: [[маленький → мал]], [[большой → велик]]; tylko krótkie: [[рад]], [[должен]]."},
   {tbl:{head:["pełna","krótka: on, ona, oni"],ru:[0],rows:KF.slice(4).map(x=>[x[0],"[["+[x[1],x[2],x[4]].join(", ")+"]]"])}}]},
  {h:"Kiedy forma PEŁNA",blocks:[
   {p:"Forma pełna opisuje cechę **przy rzeczowniku** albo stałą cechę."},
   {tbl:{head:["sytuacja","[[przykład]]"],rows:[["rzeczownik + przymiotnik","[[Закопане – зимняя столица Польши.]]"],["po słowie **такой**","[[Отчего ты сегодня такой печальный?]]"],["stopień najwyższy z **самый**","[[Она самая способная в классе.]]"],["porównanie: **как, будто, словно**","[[Он спал как убитый.]]"],["klimat, pogoda, noce, dni","[[Климат здесь мягкий. Ночи тёплые.]]"]]}},
   {ex:[["Чемодан был такой тяжёлый, что мы его несли вдвоём.","Walizka była tak ciężka, że nieśliśmy ją we dwóch."]]}]},
  {h:"Kiedy forma KRÓTKA",blocks:[
   {p:"Forma krótka jest **orzeczeniem** – szczególnie, gdy przymiotnik ma przy sobie dopowiedzenie (od czego? dla kogo? do czego?)."},
   {tbl:{head:["sytuacja","[[przykład]]"],rows:[
    ["z rzeczownikiem – chwilowość, warunek (dla kogo? przy czym?)","[[Стол оказался мал для игры.]]"],["z zaimkiem","[[Костюм велик тебе. Пальто мне широко.]]"],["z bezokolicznikiem","[[Я готов помочь. Ты должен дочитать эту книгу.]]"],
    ["ze zdaniem podrzędnym (что, чтобы)","[[Мы уверены, что ты сдашь экзамен.]]"],["po: это, всё, что, вот что, одно, другое","[[Это интересно. Всё понятно.]]"],["z **будь / будьте** – prośba, grzeczność","[[Будьте добры, последите за моей сумкой.]]"],
    ["po **как ни**","[[Как ни интересна наша беседа, пора её заканчивать.]]"],["po **так**","[[Отчего ты так печален?]]"],["stopień wyższy z **более**","[[Она более талантлива, чем её сестра.]]"],["ekspresja, odwrócony szyk","[[Красив город Москва!]]"]]}},
   {ex:[["Эта задача сама по себе лёгкая, но для первого курса она безусловно трудна.","To zadanie samo w sobie jest łatwe, ale dla pierwszego roku jest zdecydowanie trudne."],["Бабушка добра к детям.","Babcia jest dobra dla dzieci."],["Чистый воздух полезен для здоровья.","Czyste powietrze jest zdrowe."],["Мы довольны полученными результатами.","Jesteśmy zadowoleni z uzyskanych wyników."],["Ребёнок слишком мал, чтобы научиться писать.","Dziecko jest za małe, żeby nauczyć się pisać."],["Будь спокоен, всё наладится.","Bądź spokojny, wszystko się ułoży."]]},
   {warn:"[[такой]] + forma **pełna**, [[так]] + forma **krótka**: [[Чемодан был такой тяжёлый]] – [[Чемодан был так тяжёл, что я не мог его поднять]]."}]},
  {h:"Stała cecha czy chwilowy stan?",blocks:[
   {p:"Czasem forma pełna oznacza cechę **stałą**, a krótka – **chwilową**:"},
   {ex:[["Его отец больной, и поэтому он давно нигде не работает.","Jego ojciec jest chory (przewlekle) i dlatego od dawna nigdzie nie pracuje."],["Сергей здоровый и сильный, но сейчас он болен.","Siergiej jest zdrowy i silny, ale teraz jest chory."],["Он спокойный. / Он спокоен.","Jest spokojny (z natury). / Jest (teraz) spokojny."],["Василий счастливый, ему всегда везёт. / Я сегодня счастлив, мне повезло.","Wasilij to szczęściarz, zawsze ma szczęście. / Jestem dziś szczęśliwy, poszczęściło mi się."]]}]},
  {h:"Inne znaczenie formy krótkiej",blocks:[
   {tbl:{head:["forma pełna","forma krótka"],rows:[["[[живой]] – żywy, żywiołowy: [[Твой ребёнок очень живой.]]","[[жив]] – żyje: [[Ребёнок жив, а мать умерла.]]"],["[[хороший]] – dobry: [[Хорошие люди и он, и она.]]","[[хороша]] – ładna: [[Хороша ли она?]]"],["[[плохой]] – zły (człowiek): [[Женя очень плохой.]]","[[плох]] – w złym stanie: [[Женя очень плох. Врачи опасаются за его жизнь.]]"],["[[Плохое дело.]] – Sprawa jest zła.","[[Дело плохо.]] – Źle się sprawa ma."]]}},
   {ex:[["Разговор между нами был живой, непринуждённый.","Rozmowa między nami była żywa, swobodna."]]}]},
  {h:"Imiesłowy bierne: pełny czy krótki?",blocks:[
   {p:"Tak samo działają imiesłowy bierne. **Pełny** – przy rzeczowniku (przydawka, często po przecinku): [[книга, изданная небольшим тиражом]]. **Krótki** – orzeczenie (co się stało z podmiotem?): [[книга уже распродана]]."},
   {ex:[["Материалы, помещённые на сайте, были удалены.","Materiały zamieszczone na stronie zostały usunięte."],["В архивах обнаружена хроника, написанная во время этих событий.","W archiwach odnaleziono kronikę napisaną w czasie tych wydarzeń."]]},
   {rule:"Sprawdź, czy w zdaniu jest już orzeczenie. Jeśli nie ma – forma krótka nim będzie ([[В первом томе помещена статья]]). Jeśli jest – imiesłów przy rzeczowniku ma formę pełną ([[слова, произнесённые на встрече, произвели впечатление]])."}]}
 ],
 words:[{h:"Forma krótka",fl:"Forma krótka",groups:[{t:"pełna → krótka",items:KF.map(x=>[`${x[0]} – ${x[1]}, ${x[2]}, ${x[4]}`,x[5]])},
  {t:"Różne znaczenia",items:[["живой – жив","żywiołowy – żyje"],["хороший – хороша","dobry – ładna"],["плохой – плох","zły – w złym stanie"],["больной – болен","chory przewlekle – (teraz) chory"],["счастливый – счастлив","szczęściarz – (teraz) szczęśliwy"]]},
  {t:"Zwroty",items:[["Будьте добры, …","Proszę być tak uprzejmym…"],["Я готов помочь.","Jestem gotów pomóc."],["Я рад …","Cieszę się …"],["Костюм тебе велик.","Garnitur jest na ciebie za duży."],["Как ни странно, …","Choć to dziwne, …"],["Всё понятно.","Wszystko jasne."]]}]}],
 exsets:[
  {title:"Pełna czy krótka? – ćwiczenie z zajęć",note:"Imiesłowy i przymiotniki: przy rzeczowniku – pełna, jako orzeczenie – krótka.",items:kwItems},
  {title:"Pełna czy krótka? – reguły",note:"такой → pełna, так → krótka; будьте, рад, готов, как ни → krótka; klimat, porównanie, самый → pełna.",items:[
   g("Отчего ты сегодня такой ___?","печальный","Czemu jesteś dziś taki smutny?",["печальный","печален"]),g("Отчего ты так ___?","печален","Czemu jesteś taki smutny?",["печален","печальный"]),
   g("___ добры, закройте дверь.","Будьте","Proszę być tak uprzejmym i zamknąć drzwi.",["Будьте","Будете"]),g("Будьте ___, закройте дверь.","добры","",["добры","добрые"]),
   g("Я ___ помочь тебе.","готов","Jestem gotów ci pomóc.",["готов","готовый"]),g("Климат здесь ___.","мягкий","Klimat jest tu łagodny.",["мягкий","мягок"]),
   g("Она самая ___ в группе.","способная","Jest najzdolniejsza w grupie.",["способная","способна"]),g("Эти брюки мне ___.","длинны","Te spodnie są na mnie za długie.",["длинны","длинные"]),
   g("Сергей здоровый, но сейчас он ___.","болен","Siergiej jest zdrowy, ale teraz jest chory.",["болен","больной"]),g("Всё ___.","понятно","Wszystko jasne.",["понятно","понятное"]),
   g("Ребёнок слишком ___, чтобы ходить в школу.","мал","Dziecko jest za małe, żeby chodzić do szkoły.",["мал","маленький"]),g("Мы ___ результатами.","довольны","Jesteśmy zadowoleni z wyników.",["довольны","довольные"]),
   g("Он спал как ___.","убитый","Spał jak zabity.",["убитый","убит"]),g("Как ни ___ эта книга, я её не дочитал.","интересна","Choć ta książka jest ciekawa, nie doczytałem jej.",["интересна","интересная"]),
   g("___ город Москва!","Красив","Piękne jest miasto Moskwa!",["Красив","Красивый"]),g("Чистый воздух ___ для здоровья.","полезен","Czyste powietrze jest zdrowe.",["полезен","полезный"]),
   g("Она более ___, чем её сестра.","талантлива","Jest bardziej utalentowana niż jej siostra.",["талантлива","талантливая"]),g("Ребёнок ___, а мать умерла.","жив","Dziecko żyje, a matka zmarła.",["жив","живой"]),
   g("Твой ребёнок очень ___.","живой","Twoje dziecko jest bardzo żywiołowe.",["живой","жив"]),g("Женя очень ___. Врачи опасаются за его жизнь.","плох","Żenia jest w bardzo złym stanie. Lekarze boją się o jego życie.",["плох","плохой"])]},
  {title:"Utwórz formę krótką",note:"Uważaj na wstawne е/о/ё w formie męskiej.",items:KF.filter(x=>x[0]!=="должный").flatMap(x=>[g(`${x[0]} → он ___`,x[1],x[5]),g(`${x[0]} → она ___`,x[2],x[5])])},
  {title:"Przetłumacz na rosyjski",pl:true,free:true,note:"Szyk wyrazów może się różnić.",items:[
   g("Jestem gotów pomóc.","[Я |]готов помочь."),g("Wszystko jasne.","Всё понятно."),g("Ta kurtka jest na mnie za duża.","Эта куртка мне велика."),g("Książka jest już wyprzedana.","Книга уже распродана."),
   g("Jesteśmy zadowoleni z wyników.","[Мы |]довольны результатами."),g("Proszę być tak uprzejmym i otworzyć okno.","Будьте добры, откройте окно.")]}
 ],
 drill:KF.filter(x=>x[0]!=="должный").flatMap(x=>[1,2,4].map(i=>({q:x[0],t:"forma krótka – "+LAB[i-1],a:[x[i]]}))),
 drillTitle:"Trening: forma krótka"
});
})();
