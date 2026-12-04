/* Gramatyka → Czasowniki: tryb rozkazujący (повелительное наклонение) – karta z zajęć: teoria + trzy ćwiczenia, rozszerzone. */
(function(){
const g=(q,a,pl,o)=>Object.assign({q,a:Array.isArray(a)?a:[a]},pl?{pl}:{},o?{opts:o}:{});
/* [bezokolicznik, они …, ты!, вы!, polski, grupa] – grupa: v (samogłoska → -й), e (akcent na końcówce → -и), s (akcent na temacie → -ь), x (wyjątek) */
const V=[
 ["читать","чита́ют","чита́й","чита́йте","czytać","v"],["делать","де́лают","де́лай","де́лайте","robić","v"],["слушать","слу́шают","слу́шай","слу́шайте","słuchać","v"],
 ["отдыхать","отдыха́ют","отдыха́й","отдыха́йте","odpoczywać","v"],["открыть","откро́ют","откро́й","откро́йте","otworzyć","v"],["закрыть","закро́ют","закро́й","закро́йте","zamknąć","v"],
 ["советовать","сове́туют","сове́туй","сове́туйте","radzić","v"],["рисовать","рису́ют","рису́й","рису́йте","rysować","v"],["танцевать","танцу́ют","танцу́й","танцу́йте","tańczyć","v"],
 ["опаздывать","опа́здывают","опа́здывай","опа́здывайте","spóźniać się","v"],["повторять","повторя́ют","повторя́й","повторя́йте","powtarzać","v"],
 ["петь","пою́т","по́й","по́йте","śpiewać","v"],["мыть","мо́ют","мо́й","мо́йте","myć","v"],
 ["заниматься","занима́ются","занима́йся","занима́йтесь","uczyć się, zajmować się","v"],["раздеваться","раздева́ются","раздева́йся","раздева́йтесь","rozbierać się","v"],
 ["угощаться","угоща́ются","угоща́йся","угоща́йтесь","częstować się","v"],["улыбаться","улыба́ются","улыба́йся","улыба́йтесь","uśmiechać się","v"],
 ["писать","пи́шут (пишу́)","пиши́","пиши́те","pisać","e"],["написать","напи́шут (напишу́)","напиши́","напиши́те","napisać","e"],["говорить","говоря́т (говорю́)","говори́","говори́те","mówić","e"],
 ["сказать","ска́жут (скажу́)","скажи́","скажи́те","powiedzieć","e"],["рассказать","расска́жут (расскажу́)","расскажи́","расскажи́те","opowiedzieć","e"],
 ["смотреть","смо́трят (смотрю́)","смотри́","смотри́те","patrzeć, oglądać","e"],["звонить","звоня́т (звоню́)","звони́","звони́те","dzwonić","e"],
 ["учить","у́чат (учу́)","учи́","учи́те","uczyć (się)","e"],["ходить","хо́дят (хожу́)","ходи́","ходи́те","chodzić","e"],["идти","иду́т","иди́","иди́те","iść","e"],
 ["прийти","приду́т","приди́","приди́те","przyjść","e"],["войти","войду́т","войди́","войди́те","wejść","e"],["сидеть","сидя́т (сижу́)","сиди́","сиди́те","siedzieć","e"],
 ["спросить","спро́сят (спрошу́)","спроси́","спроси́те","zapytać","e"],["повторить","повторя́т (повторю́)","повтори́","повтори́те","powtórzyć","e"],
 ["курить","ку́рят (курю́)","кури́","кури́те","palić","e"],["помочь","помо́гут (помогу́)","помоги́","помоги́те","pomóc","e"],["взять","возьму́т","возьми́","возьми́те","wziąć","e"],
 ["садиться","садя́тся (сажу́сь)","сади́сь","сади́тесь","siadać","e"],["проходить","прохо́дят (прохожу́)","проходи́","проходи́те","przechodzić, wchodzić","e"],
 ["ответить","отве́тят (отве́чу)","отве́ть","отве́тьте","odpowiedzieć","s"],["готовить","гото́вят (гото́влю)","гото́вь","гото́вьте","gotować, przygotować","s"],
 ["забыть","забу́дут (забу́ду)","забу́дь","забу́дьте","zapomnieć","s"],["встать","вста́нут (вста́ну)","вста́нь","вста́ньте","wstać","s"],
 ["поставить","поста́вят (поста́влю)","поста́вь","поста́вьте","postawić","s"],["верить","ве́рят (ве́рю)","ве́рь","ве́рьте","wierzyć","s"],
 ["встретить","встре́тят (встре́чу)","встре́ть","встре́тьте","spotkać, przywitać","s"],["сесть","ся́дут (ся́ду)","ся́дь","ся́дьте","usiąść","s"],
 ["плакать","пла́чут (пла́чу)","пла́чь","пла́чьте","płakać","s"],["резать","ре́жут (ре́жу)","ре́жь","ре́жьте","kroić","s"],["одеться","оде́нутся (оде́нусь)","оде́нься","оде́ньтесь","ubrać się","s"],
 ["давать","даю́т","дава́й","дава́йте","dawać","x"],["вставать","встаю́т","встава́й","встава́йте","wstawać","x"],["продавать","продаю́т","продава́й","продава́йте","sprzedawać","x"],
 ["узнавать","узнаю́т","узнава́й","узнава́йте","dowiadywać się","x"],["пить","пьют","пе́й","пе́йте","pić","x"],["бить","бьют","бе́й","бе́йте","bić","x"],
 ["лить","льют","ле́й","ле́йте","lać","x"],["шить","шьют","ше́й","ше́йте","szyć","x"],["быть","—","бу́дь","бу́дьте","być","x"],["есть","едя́т","е́шь","е́шьте","jeść","x"],
 ["ехать","е́дут","поезжа́й","поезжа́йте","jechać","x"],["лечь","ля́гут","ля́г","ля́гте","położyć się","x"],["бежать","бегу́т","беги́","беги́те","biec","x"],
 ["дать","даду́т","да́й","да́йте","dać","x"],["помнить","по́мнят (по́мню)","по́мни","по́мните","pamiętać","x"]];
const GR={v:"samogłoska → -й / -йте",e:"akcent na końcówce → -и / -ите",s:"akcent na temacie → -ь / -ьте",x:"wyjątki"};
const plain=s=>s.replace(/́/g,"");
/* odpowiedzi do wyboru: obie formy rozkazu, forma z innej reguły (-и ↔ -ь), bezokolicznik, forma они */
const other=t=>/и$/.test(t)?t.slice(0,-1)+"ь":/[ьй]$/.test(t)?t.slice(0,-1)+"и":t+"и";
const optsOf=x=>{const t=plain(x[2]),w=plain(x[3]),o=[t,w,other(t),x[0],plain(x[1]).split(" (")[0]].filter(v=>v&&v!=="—");return [...new Set(o)]};
const imp=(x,k)=>g(x[0]+" → "+(k?"вы":"ты")+" ___",plain(x[k?3:2]),x[4],optsOf(x));

Rosyjski.addTopic({group:"Gramatyka",sub:"Czasowniki",id:"rozkaz",ru:"Читай! Читайте!",pl:"Tryb rozkazujący",added:"2026-12-03",
 desc:"повелительное наклонение: -й, -и, -ь, wyjątki, aspekt, давай(те), пусть",
 theory:[
  {h:"Jak tworzymy tryb rozkazujący",blocks:[
   {p:"[[Повелительное наклонение]] tworzymy od formy **3. osoby liczby mnogiej** ([[они]]): odcinamy końcówkę **-ют / -ут / -ят / -ат** i patrzymy, na co kończy się temat. Forma dla [[ты]] to sam rozkaz, dla [[вы]] (kilka osób albo grzecznie do jednej) dodajemy **-те**."},
   {tbl:{head:["temat po odcięciu końcówki","ты / вы","przykład"],rows:[
    ["kończy się na **samogłoskę** (akcent bez znaczenia)","**-й / -йте**","[[читают]] → [[читай / читайте]]"],
    ["kończy się na **spółgłoskę**, akcent w 1. os. lp. na **końcówce** ([[говорю́]])","**-и / -ите**","[[говорят]] → [[говори / говорите]]"],
    ["kończy się na **spółgłoskę**, akcent w 1. os. lp. na **temacie** ([[гото́влю]])","**-ь / -ьте**","[[готовят]] → [[готовь / готовьте]]"]]}},
   {rule:"Akcent sprawdzamy w formie **я**: [[пишу́]] → [[пиши́]], [[смотрю́]] → [[смотри́]], ale [[отве́чу]] → [[отве́ть]], [[забу́ду]] → [[забу́дь]]. Wymiana spółgłosek z formy [[я]] **nie** przechodzi do rozkazu: [[гото́влю]], ale [[гото́вь]]; [[отве́чу]], ale [[отве́ть]]."},
   {rule:"Czasowniki zwrotne: po samogłosce **-ся**, po spółgłosce **-сь**: [[занимайся]] / [[занимайтесь]], [[садись]] / [[садитесь]], [[оденься]] / [[оденьтесь]]."},
   {warn:"Po **dwóch spółgłoskach** na końcu tematu zawsze **-и**, nawet gdy akcent pada na temat: [[по́мнить]] → [[по́мни]], [[по́мните]]."}]},
  {h:"Wyjątki – do nauczenia na pamięć",blocks:[
   {p:"Czasowniki z **-ава-** ([[давать]], [[вставать]], [[продавать]], [[узнавать]], [[создавать]]) tworzą rozkaz od **bezokolicznika** – **-ва-** zostaje:"},
   {tbl:{head:["bezokolicznik","ты","вы"],ru:[0,1,2],rows:[["давать","давай!","давайте!"],["вставать","вставай!","вставайте!"],["продавать","продавай!","продавайте!"]]}},
   {p:"[[пить]], [[бить]], [[лить]], [[шить]] – w rozkazie **-ей**:"},
   {tbl:{head:["bezokolicznik","ты","вы"],ru:[0,1,2],rows:[["пить","пей!","пейте!"],["бить","бей!","бейте!"],["лить","лей!","лейте!"],["шить","шей!","шейте!"]]}},
   {p:"Czasowniki nieregularne:"},
   {tbl:{head:["bezokolicznik","ты","вы"],ru:[0,1,2],rows:[["быть","будь!","будьте!"],["есть","ешь!","ешьте!"],["ехать","поезжай!","поезжайте!"],["лечь","ляг!","лягте!"],["бежать","беги!","бегите!"],["дать","дай!","дайте!"]]}},
   {ex:[["Будь спокоен, всё наладится.","Bądź spokojny, wszystko się ułoży."],["Ешь суп, пока горячий!","Jedz zupę, póki gorąca!"],["Поезжайте прямо, потом налево.","Proszę jechać prosto, potem w lewo."]]}]},
  {h:"Który aspekt?",blocks:[
   {tbl:{head:["sytuacja","aspekt","[[przykład]]"],rows:[
    ["jednorazowa, konkretna prośba lub polecenie","**dokonany**","[[Откройте, пожалуйста, окно.]]"],
    ["zaproszenie, gościnność, uprzejma zachęta","**niedokonany**","[[Проходите, садитесь, раздевайтесь, угощайтесь!]]"],
    ["czynność powtarzana, ogólna rada","**niedokonany**","[[Читайте каждый день!]]"],
    ["ponaglenie – zacznij wreszcie (osoba już wie, co ma zrobić)","**niedokonany**","[[Профессор вас ждёт, входите!]]"],
    ["zakaz: **не** + rozkaz","**niedokonany**","[[Не опаздывай! Не курите здесь!]]"],
    ["ostrzeżenie przed niechcianym skutkiem: **не** + rozkaz","**dokonany**","[[Смотри, не упади! Не забудь ключи!]]"]]}},
   {rule:"Zakaz (nie rób tego) = **не + niedokonany**: [[Не говори ему!]]. Ostrzeżenie (uważaj, żeby się nie stało) = **не + dokonany**, często ze [[смотри]]: [[Смотри, не опоздай!]] – Uważaj, żebyś się nie spóźnił!"},
   {ex:[["Пожалуйста, входите в кабинет, профессор вас ждёт.","Proszę wejść do gabinetu, profesor na pana czeka. (ponaglenie, zaproszenie)"],["Извините, повторите, пожалуйста, ваш вопрос.","Przepraszam, proszę powtórzyć pytanie. (jednorazowa prośba)"],["Не забудь закрыть дверь, когда будешь уходить!","Nie zapomnij zamknąć drzwi, kiedy będziesz wychodzić! (ostrzeżenie)"]]}]},
  {h:"Rozkaz dla „my” i „on / oni”",blocks:[
   {tbl:{head:["znaczenie","konstrukcja","[[przykład]]"],rows:[
    ["zachęta **my** – czynność ogólna, trwająca","[[Давай / Давайте]] + bezokolicznik **niedokonany**","[[Давайте читать!]] – Czytajmy!"],
    ["zachęta **my** – jedna, konkretna czynność","[[Давай / Давайте]] + forma **мы** czasownika **dokonanego**","[[Давайте пойдём в кино!]] – Chodźmy do kina!"],
    ["**niech** on / ona / oni","[[Пусть / Пускай]] + 3. osoba","[[Пусть он напишет письмо.]] – Niech on napisze list."]]}},
   {rule:"[[Давай]] – do jednej osoby na „ty”, [[давайте]] – do kilku osób albo grzecznie. Ruch jednokierunkowy w zachęcie: [[Давайте пойдём / поедем]], a w mowie potocznej samo [[Пойдём!]], [[Поехали!]]."},
   {ex:[["Пусть они входят.","Niech wejdą."],["Пусть всегда будет солнце!","Niech zawsze będzie słońce!"],["Давай поговорим.","Porozmawiajmy."],["Давайте не будем спорить.","Nie kłóćmy się. (не будем + bezokolicznik)"]]}]}
 ],
 words:[{h:"Tryb rozkazujący",fl:"Tryb rozkazujący",groups:[
  ...Object.keys(GR).map(k=>({t:GR[k],items:V.filter(x=>x[5]===k).map(x=>[x[2]+" / "+x[3],x[4]+" ← "+x[0]])})),
  {t:"Zwroty",items:[["Проходите, садитесь!","Proszę wejść, proszę usiąść!"],["Раздевайтесь, угощайтесь!","Proszę się rozebrać, proszę się częstować!"],["Будьте добры, …","Proszę być tak uprzejmym…"],
   ["Смотри, не упади!","Uważaj, nie przewróć się!"],["Не забудь ключи!","Nie zapomnij kluczy!"],["Давайте читать!","Czytajmy!"],["Давайте пойдём в кино!","Chodźmy do kina!"],["Пусть он напишет.","Niech on napisze."],["Поехали!","Jedziemy! Ruszamy!"]]}]}],
 exsets:[
  {title:"Utwórz tryb rozkazujący – ćwiczenie z zajęć",note:"Forma на „ты” i на „вы”. Akcentów nie musisz wpisywać.",items:["писать","ответить","готовить","советовать","пить","вставать"].map(v=>V.find(x=>x[0]===v)).flatMap(x=>[imp(x,0),imp(x,1)])},
  {title:"Tryb rozkazujący – wszystkie czasowniki",note:"Patrz na formę они i akcent w formie я. Wyjątki: -ава-, пить/бить, быть, есть, ехать, лечь, бежать.",items:V.flatMap(x=>[imp(x,0),imp(x,1)])},
  {title:"Wybierz właściwy aspekt – ćwiczenie z zajęć",note:"Konkretna prośba → dokonany; zaproszenie, ponaglenie, zakaz → niedokonany; ostrzeżenie z не → dokonany.",items:[
   g("Пожалуйста, ___ в кабинет, профессор вас ждёт.","входите","Proszę wejść do gabinetu, profesor na pana czeka.",["входите","войдите"]),
   g("Не ___ закрыть дверь, когда будешь уходить!","забудь","Nie zapomnij zamknąć drzwi, kiedy będziesz wychodzić!",["забывай","забудь"]),
   g("Извините, ___, пожалуйста, ваш вопрос.","повторите","Przepraszam, proszę powtórzyć pytanie.",["повторяйте","повторите"]),
   g("Здесь нельзя фотографировать! Не ___ снимки.","делайте","Tu nie wolno fotografować! Proszę nie robić zdjęć.",["делайте","сделайте"]),
   g("Гости приехали! ___ их у входа!","Встречайте","Goście przyjechali! Witajcie ich przy wejściu!",["Встречайте","Встретьте"])]},
  {title:"Aspekt w trybie rozkazującym – więcej zdań",note:"Zasady jak wyżej. Przeczenie: zakaz → niedokonany, ostrzeżenie → dokonany.",items:[
   g("___, пожалуйста, окно – здесь душно.","Откройте","Proszę otworzyć okno – tu jest duszno.",["Откройте","Открывайте"]),
   g("Не ___ здесь, это запрещено!","курите","Proszę tu nie palić, to zabronione!",["курите","закурите"]),
   g("Смотри, не ___ – на улице скользко!","упади","Uważaj, nie przewróć się – na ulicy jest ślisko!",["падай","упади"]),
   g("Не ___ на занятия!","опаздывай","Nie spóźniaj się na zajęcia!",["опаздывай","опоздай"]),
   g("Смотри, не ___ на поезд!","опоздай","Uważaj, żebyś nie spóźnił się na pociąg!",["опаздывай","опоздай"]),
   g("___ каждый день по-русски – и будет результат.","Читайте","Czytajcie codziennie po rosyjsku – i będzie efekt.",["Читайте","Прочитайте"]),
   g("___ этот текст до завтра.","Прочитайте","Przeczytajcie ten tekst do jutra.",["Читайте","Прочитайте"]),
   g("Проходите, ___, чувствуйте себя как дома!","садитесь","Proszę wejść, proszę usiąść, proszę czuć się jak u siebie!",["садитесь","сядьте"]),
   g("Не ___ ему, это секрет!","говори","Nie mów mu, to tajemnica!",["говори","скажи"]),
   g("___ мне, пожалуйста, завтра в десять.","Позвоните","Proszę do mnie zadzwonić jutro o dziesiątej.",["Звоните","Позвоните"]),
   g("Ну что же ты стоишь? ___ же!","Говори","No czemu tak stoisz? Mówże!",["Говори","Скажи"]),
   g("Не ___ ключи!","забудь","Nie zapomnij kluczy!",["забывай","забудь"])]},
  {title:"Давай / давайте, пусть",note:"Давайте + niedokonany bezokolicznik albo forma мы dokonanego; пусть + 3. osoba.",items:[
   g("Czytajmy! → ___ читать!","Давайте"),g("Chodźmy do kina! → Давайте ___ в кино!","пойдём"),g("Niech on napisze list. → ___ он напишет письмо.","Пусть"),
   g("Niech wejdą. → Пусть они ___.","входят"),g("Porozmawiajmy (ty). → ___ поговорим.","Давай"),g("Niech zawsze będzie słońce! → Пусть всегда ___ солнце!","будет"),
   g("Zróbmy to razem. → Давайте ___ это вместе.","сделаем"),g("Niech ona zadzwoni. → Пусть она ___.","позвонит")]},
  {title:"Przetłumacz na rosyjski – ćwiczenie z zajęć",pl:true,free:true,note:"Szyk wyrazów może się różnić. „Proszę + bezokolicznik” to po rosyjsku zwykle rozkaz na „вы”.",items:[
   g("Zjedz tę zupę i wypij sok!","Съешь [этот|] суп и выпей сок!"),g("Nie spóźniaj się na zajęcia.","Не опаздывай на [занятия|пары|урок]."),
   g("Proszę usiąść i odpocząć.","[Садитесь|Сядьте][, пожалуйста,|] и [отдохните|отдыхайте]."),
   g("Niech oni powiedzą prawdę.","Пусть они скажут правду."),g("Chodźmy jutro do teatru!","[Давайте|Давай] пойдём завтра в театр!")]},
  {title:"Przetłumacz na rosyjski – więcej zdań",pl:true,free:true,note:"Pamiętaj o aspekcie i o -те przy formie grzecznościowej.",items:[
   g("Proszę otworzyć okno.","Откройте[,|] пожалуйста[,|] окно."),g("Proszę wejść, proszę się rozebrać!","Проходите, раздевайтесь!"),g("Nie pal tutaj!","Не кури здесь!"),
   g("Uważaj, nie przewróć się!","Смотри, не упади!"),g("Nie zapomnij kluczy!","Не забудь ключи!"),g("Pij więcej wody!","Пей больше воды!"),
   g("Bądź spokojny, wszystko się ułoży.","Будь спокоен, всё наладится."),g("Proszę jechać prosto.","Поезжайте прямо."),g("Połóż się i śpij!","Ляг и спи!"),
   g("Czytajmy po rosyjsku!","[Давайте|Давай] читать по-русски!"),g("Niech on zadzwoni jutro.","Пусть он позвонит завтра."),g("Odpowiedz na moje pytanie!","Ответь на мой вопрос!")]}
 ],
 drill:V.flatMap(x=>[{q:x[0],t:"rozkaz – ты",a:[plain(x[2])]},{q:x[0],t:"rozkaz – вы",a:[plain(x[3])]}]),
 drillTitle:"Trening: tryb rozkazujący"
});
window.ROSYJSKI_ROZKAZ=V;
})();
