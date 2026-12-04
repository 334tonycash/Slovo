/* Studia eurazjatyckie → Знаки зодиака: cechy charakteru (karta z zajęć). Ćwiczenia, tłumaczenia i teoria – własne. */
(function(){
/* [znak, polski, daty, D. lp. (pod znakiem …), zalety, wady] */
const Z=[
 ["Овен","Baran","21.03–19.04","Овна",
  [["дружелюбный","przyjazny"],["открытый","otwarty"],["оптимистичный","optymistyczny"],["смелый","odważny"],["авантюрный","lubiący przygody, ryzykant"],["предприимчивый","przedsiębiorczy, rzutki"],["лидер","lider"],["готовый принять любой вызов","gotowy podjąć każde wyzwanie"],["обладает чувством юмора","ma poczucie humoru"]],
  [["упрямый","uparty"],["незрелый","niedojrzały"],["нетерпеливый","niecierpliwy"],["вспыльчивый","porywczy, wybuchowy"],["высокомерный","wyniosły, arogancki"],["конфронтационный","konfrontacyjny, kłótliwy"]]],
 ["Телец","Byk","20.04–20.05","Тельца",
  [["терпеливый","cierpliwy"],["надёжный","niezawodny – można na nim polegać w trudnej chwili"],["щедрый","hojny"],["верный","wierny"],["чрезвычайно практичный","niezwykle praktyczny"],["осторожный","ostrożny"]],
  [["упрямый","uparty"],["материалистический","materialistyczny – lubi wydawać na jedzenie, ubrania i wszelki dobytek"],["самоуверенный","zadufany w sobie, zbyt pewny siebie"]]],
 ["Близнецы","Bliźnięta","21.05–20.06","Близнецов",
  [["выразительный","ekspresyjny, wyrazisty"],["энтузиастичный","pełen entuzjazmu"],["любопытный","ciekawy świata, ciekawski"],["остроумный","dowcipny, błyskotliwy"]],
  [["склонный к сплетням","skłonny do plotek"],["поверхностный","powierzchowny"],["тревожный","niespokojny, lękliwy"],["двуликий","dwulicowy"],["непоследовательный","niekonsekwentny"]]],
 ["Рак","Rak","21.06–22.07","Рака",
  [["заботливый","troskliwy"],["защитник","obrońca, opiekun"],["эмпатичный","empatyczny"],["чуткий","wrażliwy na innych, czuły"],["спонтанный","spontaniczny"],["эмоциональный","emocjonalny"]],
  [["пессимистичный","pesymistyczny"],["капризный","kapryśny"],["легко уязвимый","łatwo go zranić"]]],
 ["Лев","Lew","23.07–22.08","Льва",
  [["мужественный","mężny, odważny"],["прирождённый лидер","urodzony przywódca"],["верный","wierny"],["креативный","kreatywny"],["амбициозный","ambitny"],["талантливый","utalentowany"],["энергичный","energiczny"],["дружелюбный","przyjazny"],["прощающий","wybaczający"],["щедрый","hojny"],["уверенный в себе","pewny siebie"]],
  [["доминирующий","dominujący"],["упрямый","uparty"],["властный","władczy"],["гордый","dumny"],["эгоистичный","egoistyczny"],["мелодраматичный","melodramatyczny"]]],
 ["Дева","Panna","23.08–22.09","Девы",
  [["умный","mądry, inteligentny"],["аналитический","analityczny"],["надёжный","niezawodny – można na nim polegać w trudnej chwili"],["скромный","skromny"],["талантливый","utalentowany"],["интеллигентный","kulturalny, dobrze wychowany"],["лидер","lider"],["преданный делу","oddany sprawie"]],
  [["перфекционист","perfekcjonista"],["консервативный","konserwatywny"],["суровый","surowy"],["осуждающий","osądzający, krytykancki"],["требовательный","wymagający"]]],
 ["Весы","Waga","23.09–22.10","Весов",
  [["дипломатичный","dyplomatyczny"],["уравновешенный","zrównoważony"],["справедливый","sprawiedliwy"],["терпеливый","cierpliwy"],["миролюбивый","pokojowo nastawiony, zgodny"],["обаятельный","czarujący"],["привлекательный","atrakcyjny"],["весёлый","wesoły"],["общительный","towarzyski"],["внимательный","uważny, troskliwy"]],
  [["ненадёжный","zawodny, niesolidny"],["нерешительный","niezdecydowany"],["манипулятивный","manipulujący"],["поверхностный","powierzchowny"]]],
 ["Скорпион","Skorpion","23.10–21.11","Скорпиона",
  [["решительный","zdecydowany, stanowczy"],["страстный","namiętny"],["амбициозный","ambitny"],["интуитивный","intuicyjny"],["энергичный","energiczny"],["целеустремлённый","konsekwentnie dążący do celu"],["привлекательный","atrakcyjny"],["лояльный","lojalny"]],
  [["подозрительный","podejrzliwy"],["ревнивый","zazdrosny (w związku)"],["манипулятивный","manipulujący"],["мстительный","mściwy"],["контролирующий","kontrolujący"],["требовательный","wymagający"]]],
 ["Стрелец","Strzelec","22.11–21.12","Стрельца",
  [["оптимистичный","optymistyczny"],["разносторонний","wszechstronny"],["независимый","niezależny"],["философ","filozof"],["весёлый","wesoły"],["любопытный","ciekawy świata, ciekawski"],["энергичный","energiczny"],["честный","uczciwy, szczery"]],
  [["бестактный","nietaktowny"],["суровый","surowy"],["жестокий","okrutny"],["небрежный","niedbały"],["безответственный","nieodpowiedzialny"],["непоследовательный","niekonsekwentny"]]],
 ["Козерог","Koziorożec","22.12–19.01","Козерога",
  [["честолюбивый","ambitny, żądny uznania"],["находчивый","zaradny, pomysłowy"],["терпеливый","cierpliwy"],["ответственный","odpowiedzialny"],["целеустремлённый","konsekwentnie dążący do celu"],["трудолюбивый","pracowity"]],
  [["недоверчивый","nieufny"],["пессимистичный","pesymistyczny"],["материалистичный","materialistyczny"],["эгоистичный","egoistyczny"],["упрямый","uparty"]]],
 ["Водолей","Wodnik","20.01–18.02","Водолея",
  [["гуманитарный","o humanitarnych ideałach"],["умный","mądry, inteligentny"],["изобретательный","wynalazczy, pomysłowy"],["творческий","twórczy"],["интеллектуал","intelektualista"]],
  [["упрямый","uparty"],["непредсказуемый","nieprzewidywalny"],["неэмоциональный","chłodny, nieokazujący emocji"],["противоречивый","pełen sprzeczności"]]],
 ["Рыбы","Ryby","19.02–20.03","Рыб",
  [["творческий","twórczy"],["сострадательный","współczujący"],["интуитивный","intuicyjny"],["мечтатель","marzyciel"]],
  [["эскапист","eskapista – ucieka od rzeczywistości"],["ленивый","leniwy"],["пессимистичный","pesymistyczny"],["чувствительный","wrażliwy, przewrażliwiony"],["слабовольный","o słabej woli"]]]
];
/* słownictwo z zajęć 9 listopada (notatki OneNote) – tylko to, czego nie było na karcie o znakach */
const N9=[
 {t:"Cechy charakteru",items:[["жадный","chciwy, skąpy"],["уважительный","pełen szacunku"],["лицемерный","obłudny, hipokryta"],["равнодушный","obojętny"],["враждебный","wrogi"],["сдержанный","powściągliwy, opanowany"],["расчётливый","wyrachowany"],["злопамятный","pamiętliwy"],["неуравновешенный","niezrównoważony"],["понимающий","wyrozumiały"],["хвастун","samochwała"],["притворщик","udawacz, obłudnik"]]},
 {t:"Rzeczowniki",items:[["уважение","szacunek"],["лицемерие","hipokryzja, obłuda"],["чрезмерная самоуверенность","nadmierna pewność siebie"],["избалованный ребёнок","rozpieszczone dziecko"],["жажда власти","żądza władzy"],["сходство","podobieństwo"],["король и шут","król i błazen"],["безысходное положение","sytuacja bez wyjścia"]]},
 {t:"Czasowniki i zwroty",items:[["выпендриваться","popisywać się, szpanować (pot.)"],["притворяться","udawać"],["хвастаться (чем?)","chwalić się, przechwalać się (czym?)"],["стремиться к цели","dążyć do celu"],["обречены на какую-то судьбу","skazani na jakiś los"],["проявляются качества, черты","ujawniają się cechy"],["черты исчезли","cechy zniknęły"],["извращать","wypaczać, przeinaczać"],["извращенцы","zboczeńcy"]]},
 {t:"Uczucia i reakcje",items:[["жаловаться на ситуацию","skarżyć się na sytuację"],["жалеть о чём?","żałować czego?"],["жалоба в суд","skarga do sądu"],["сожалеть","żałować, ubolewać"],["сочувствовать (кому?)","współczuć (komu?)"],["сострадать","współczuć, współodczuwać"],["объявить траур","ogłosić żałobę"],["Как это сказывается на Вас?","Jak to na Pana/Panią wpływa?"],["рядом с галереей","obok galerii"],["переживать","przeżywać, martwić się"],["волноваться","denerwować się, martwić się"],["беспокоиться о чём?","niepokoić się o co?"]]},
 {t:"Czego nie znoszę",items:[["Я терпеть не могу …","Nie cierpię …"],["Ненавижу …","Nienawidzę …"],["Я не выношу …","Nie znoszę …"],["Меня раздражает …","Irytuje mnie …"],["Меня сердит …","Złości mnie …"]]}];
/* ćwiczenia z 19.11 – nowe słowa (bez powtórzeń) */
const C19=[
 {t:"Cechy",items:[["жалкий","żałosny, godny politowania"],["доброжелательный","życzliwy"],["добросовестный","sumienny"],["эмоциональный","emocjonalny"],["расслабленный","zrelaksowany, wyluzowany"]]},
 {t:"Cechy – rzeczowniki",items:[["качества личности","cechy osobowości"],["честолюбие","ambicja, żądza uznania"],["чрезмерное честолюбие","nadmierna ambicja"],["упрямство","upór"],["капризность","kapryśność"],["бестактность","nietakt, brak taktu"],["самоуверенность","pewność siebie, zarozumiałość"]]},
 {t:"Wielka Piątka (OCEAN)",items:[["Большая пятёрка черт личности","Wielka Piątka cech osobowości"],["открытость","otwartość"],["добросовестность","sumienność"],["экстраверсия","ekstrawersja"],["экстраверт","ekstrawertyk"],["доброжелательность","ugodowość, życzliwość"],["эмоциональность (невротизм)","emocjonalność (neurotyczność)"]]},
 {t:"Z tekstu o wyspie",items:[["крушение корабля","katastrofa statku"],["необитаемый остров","bezludna wyspa"],["лачуга из бамбука","chata z bambusa"],["ракушка","muszla"],["набор для выживания","zestaw survivalowy"],["пресная вода","woda słodka (pitna)"],["выжить – выжившие","przeżyć – ocaleni"],["вдохновлять","inspirować"],["чувствовать себя потерянным","czuć się zagubionym"],["загадочный","tajemniczy"],["наблюдать издалека","obserwować z daleka"],["наедине","na osobności"],["сундук с сокровищами","skrzynia ze skarbami"]]}];
const ANT=[["надёжный","ненадёжный","niezawodny – zawodny"],["оптимистичный","пессимистичный","optymistyczny – pesymistyczny"],["терпеливый","нетерпеливый","cierpliwy – niecierpliwy"],["ответственный","безответственный","odpowiedzialny – nieodpowiedzialny"],["решительный","нерешительный","zdecydowany – niezdecydowany"],["доверчивый","недоверчивый","ufny – nieufny"],["последовательный","непоследовательный","konsekwentny – niekonsekwentny"],["предсказуемый","непредсказуемый","przewidywalny – nieprzewidywalny"],["зрелый","незрелый","dojrzały – niedojrzały"],["тактичный","бестактный","taktowny – nietaktowny"],["скромный","высокомерный","skromny – wyniosły"],["эмоциональный","неэмоциональный","emocjonalny – chłodny"]];
const fem=a=>a.replace(/(ый|ой)$/,"ая").replace(/ий$/,/[гкхжшчщ]ий$/.test(a)?"ая":"яя");
const g=(q,a,pl)=>Object.assign({q,a:Array.isArray(a)?a:[a]},pl?{pl}:{});
const ADJ=[...new Set(Z.flatMap(z=>[...z[4],...z[5]]).map(x=>x[0]).filter(w=>/(ый|ий|ой)$/.test(w)&&!/\s/.test(w)))];
const SIGNS=Z.map(z=>z[0]);
/* „Jaki to znak?” – 3 cechy z karty, 4 znaki do wyboru */
const pick4=i=>{const o=[i,(i+3)%12,(i+6)%12,(i+9)%12].map(k=>SIGNS[k]);return o.sort((a,b)=>a.localeCompare(b,"ru"))};
const WHO=Z.map((z,i)=>g(`${z[4].slice(0,2).map(x=>x[0]).join(", ")}, но ${z[5][z[5].length>2?2:0][0]} (${pick4(i).join(", ")}) – это ___`,z[0],z[1]));

Rosyjski.addTopic({
 id:"zodiak",group:"Studia eurazjatyckie",ru:"Знаки зодиака",pl:"Znaki zodiaku i cechy charakteru",added:"2026-11-12",
 desc:"12 znaków zodiaku – zalety i wady, jak opisać charakter po rosyjsku",
 theory:[
  {h:"Знаки зодиака",blocks:[
   {p:"Pytamy: [[Кто ты по знаку зодиака?]] albo [[Какой у тебя знак зодиака?]] – odpowiadamy: [[Я Лев]], [[Я по знаку зодиака Рыбы]]. Nazwa znaku nie zmienia rodzaju: [[она Овен]], [[она Скорпион]]."},
   {tbl:{head:["znak","po polsku","daty (ok.)"],ru:[0],rows:Z.map(z=>[z[0],z[1],z[2]])}},
   {warn:"[[Близнецы, Весы, Рыбы]] mają tylko liczbę mnogą: [[он Близнецы]], [[она Весы]]. Liczba mnoga od pozostałych: [[Овен → Овны]], [[Лев → Львы]], [[Телец → Тельцы]]."}]},
  {h:"Urodzić się pod znakiem …",blocks:[
   {p:"[[родиться под знаком]] + **dopełniacz**. Uwaga na ruchome **е/о**, które znika w odmianie: [[Овен → Овна]], [[Лев → Льва]], [[Телец → Тельца]], [[Стрелец → Стрельца]]."},
   {tbl:{head:["znak","под знаком …"],ru:[0,1],rows:Z.map(z=>[z[0],z[3]])}},
   {ex:[["Я родился под знаком Льва.","Urodziłem się pod znakiem Lwa."],["Моя сестра родилась под знаком Весов.","Moja siostra urodziła się pod znakiem Wagi."],["Говорят, что Овны – прирождённые лидеры.","Mówi się, że Barany to urodzeni przywódcy."]]}]},
  {h:"Jak opisać charakter",blocks:[
   {p:"Przymiotnik zgadza się z osobą: [[он упрямый]] – [[она упрямая]] – [[они упрямые]]. Po ж, ш, ч, щ, к, г, х w lm. i rodzaju żeńskim: [[чуткий → чуткая, чуткие]]; miękkie -ий → -яя: [[разносторонний → разносторонняя]]."},
   {tbl:{head:["on","ona","oni"],ru:[0,1,2],rows:[["щедрый","щедрая","щедрые"],["весёлый","весёлая","весёлые"],["чуткий","чуткая","чуткие"],["синий","синяя","синие"]]}},
   {rule:"Przydatne zwroty z karty: [[обладает чувством юмора]] (+ **narzędnik**) = [[у него есть чувство юмора]]; [[склонен к сплетням]] (к + **celownik**); [[на него можно рассчитывать]] (на + **biernik**); [[готов принять любой вызов]]; [[преданный делу]] (+ **celownik**)."},
   {p:"Forma krótka – częsta w opisie: [[он нетерпелив, она нетерпелива]], [[он щедр, она щедра]], [[она склонна к сплетням]], [[он готов, она готова]]."},
   {ex:[["Он очень щедрый человек.","To bardzo hojny człowiek."],["Она умная и трудолюбивая, но немного упрямая.","Jest mądra i pracowita, ale trochę uparta."],["На неё всегда можно рассчитывать в трудную минуту.","Zawsze można na niej polegać w trudnej chwili."],["Он обладает отличным чувством юмора.","Ma świetne poczucie humoru."]]}]},
  {h:"Uczucia i opinie – zwroty z zajęć",blocks:[
   {p:"Po tych czasownikach przypadek jest często inny niż po polsku:"},
   {tbl:{head:["zwrot","przypadek"],ru:[0],rows:[["жаловаться на","**biernik**"],["жалеть / сожалеть о","**miejscownik**"],["беспокоиться о","**miejscownik**"],["сочувствовать","**celownik**"],["стремиться к","**celownik**"],["хвастаться","**narzędnik**"],["обречены на","**biernik**"],["сказываться на","**miejscownik**"],["рядом с","**narzędnik**"]]}},
   {ex:[["жаловаться на ситуацию","skarżyć się na sytuację"],["жалеть о прошлом","żałować przeszłości"],["беспокоиться о детях","martwić się o dzieci"],["сочувствовать другу","współczuć przyjacielowi"],["стремиться к цели","dążyć do celu"],["хвастаться успехами","chwalić się sukcesami"],["обречены на неудачу","skazani na porażkę"],["сказывается на здоровье","wpływa na zdrowie"],["рядом с галереей","obok galerii"]]},
   {rule:"Gdy coś cię złości: [[Я терпеть не могу / не выношу / ненавижу]] + **biernik** albo bezokolicznik ([[терпеть не могу лицемерие]], [[не выношу ждать]]); [[Меня раздражает / сердит]] + **mianownik** – to, co irytuje, jest podmiotem: [[меня раздражает его высокомерие]]."},
   {ex:[["Я терпеть не могу лицемерия и хвастунов.","Nie cierpię obłudy i samochwał."],["Меня раздражает его чрезмерная самоуверенность.","Irytuje mnie jego nadmierna pewność siebie."],["Он притворяется, что ему всё равно.","Udaje, że jest mu wszystko jedno."],["Как это сказывается на Вас?","Jak to na Pana wpływa?"]]}]},
  {h:"Przeciwieństwa",blocks:[
   {p:"Wiele wad to zalety z przedrostkiem **не-** albo **без-/бес-**:"},
   {tbl:{head:["zaleta","wada"],ru:[0,1],rows:ANT.map(x=>[x[0],x[1]])}},
   {p:"Znaczenia: "+ANT.map(x=>x[2]).join("; ")+"."}]},
  {h:"Rzeczowniki: ona",blocks:[
   {p:"Część cech to rzeczowniki. Formy żeńskie:"},
   {tbl:{head:["on","ona"],ru:[0,1],rows:[["лидер","лидер"],["защитник","защитница"],["мечтатель","мечтательница"],["перфекционист","перфекционистка"],["эскапист","эскапистка"],["философ","философ"],["интеллектуал","интеллектуалка"]]}}]}
 ],
 wordsDeck:"Leksyka",
 words:Z.map(z=>({h:`${z[0]} – ${z[1]}`,fl:z[1],groups:[{t:"Zalety",items:z[4]},{t:"Wady",items:z[5]}]})).concat([{h:"Ćwiczenia 19 listopada",fl:"Ćwiczenia 19.11",groups:C19},{h:"Cechy i uczucia – zajęcia 9 listopada",fl:"Z zajęć 9.11",groups:N9},{h:"Znaki zodiaku",fl:"Nazwy znaków",groups:[{t:"Znaki",items:Z.map(z=>[z[0],z[1]+" ("+z[2]+")"])},{t:"Zwroty",items:[["знак зодиака","znak zodiaku"],["Кто ты по знаку зодиака?","Spod jakiego jesteś znaku?"],["родиться под знаком (кого?)","urodzić się pod znakiem"],["черты характера","cechy charakteru"],["положительные черты","zalety, pozytywne cechy"],["отрицательные черты","wady, negatywne cechy"],["можно на него рассчитывать","można na nim polegać"]]}]}]),
 texts:[{t:"Большая пятёрка черт личности (модель OCEAN)",ru:"В теории о пяти главных чертах личности говорится о том, что существует пять типов проявления характера: Открытость, Добросовестность, Экстраверсия, Доброжелательность и Эмоциональность (Невротизм). В каждом из нас эти черты представлены в разной степени. Представим пять человек после крушения корабля на необитаемом острове. Открытая Оделия увлечена изучением острова. Экзотическая природа вдохновляет её: она собрала камни, ракушки и цветы, чтобы украсить лачугу из бамбука. Для неё это возможность научиться новому. Добросовестная Клэр оценивает серьёзность ситуации. Она рада, что захватила набор для выживания. Клэр организует всех на поиск пресной воды и пищи. Экстраверт Эмиль рад, что все выжили. Ему важно поговорить и поделиться радостью. Он собирает всех вместе, чтобы отпраздновать и исследовать остров. Доброжелательный Альберт добр от природы. Несмотря на усталость и жажду, он предлагает свой кокосовый сок Норе и всегда готов помочь. Эмоциональная Нора находится в стрессе, плачет на пляже и чувствует себя потерянной. Океан кажется ей опасным, а природа загадочной. Через восемь недель появляются два корабля. На первом корабле находится капитан Льюис Голдберг — учёный, придумавший термин «Большая пятёрка» в 1980 году. Он предпочитает наблюдать за выжившими издалека. На втором корабле плывут пять пиратов с противоположными чертами характера: первый пират расслаблен и предлагает спасти людей, второй злится и не хочет менять планы, третий слишком осторожен и хочет подумать наедине, четвёртый ищет ключ от сундука с сокровищами, а капитан пиратов запрещает останавливаться…",
   pl:"Teoria pięciu głównych cech osobowości mówi, że istnieje pięć sposobów, w jakie przejawia się charakter: Otwartość, Sumienność, Ekstrawersja, Ugodowość i Emocjonalność (Neurotyczność). W każdym z nas te cechy występują w różnym stopniu. Wyobraźmy sobie pięć osób po katastrofie statku na bezludnej wyspie. Otwarta Odelia z zapałem poznaje wyspę. Egzotyczna przyroda ją inspiruje: zebrała kamienie, muszle i kwiaty, żeby ozdobić chatę z bambusa. Dla niej to okazja, żeby nauczyć się czegoś nowego. Sumienna Claire ocenia powagę sytuacji. Cieszy się, że zabrała zestaw survivalowy. Claire organizuje wszystkich do szukania słodkiej wody i jedzenia. Ekstrawertyk Emil cieszy się, że wszyscy przeżyli. Ważne jest dla niego, żeby porozmawiać i podzielić się radością. Zbiera wszystkich razem, żeby świętować i badać wyspę. Życzliwy Albert jest z natury dobry. Mimo zmęczenia i pragnienia oddaje swój sok kokosowy Norze i zawsze jest gotów pomóc. Emocjonalna Nora jest zestresowana, płacze na plaży i czuje się zagubiona. Ocean wydaje jej się niebezpieczny, a przyroda tajemnicza. Po ośmiu tygodniach pojawiają się dwa statki. Na pierwszym jest kapitan Lewis Goldberg – naukowiec, który w 1980 roku wymyślił termin „Wielka Piątka”. Woli obserwować ocalałych z daleka. Na drugim statku płynie pięciu piratów o przeciwnych cechach charakteru: pierwszy pirat jest wyluzowany i proponuje uratować ludzi, drugi się złości i nie chce zmieniać planów, trzeci jest zbyt ostrożny i chce pomyśleć w samotności, czwarty szuka klucza do skrzyni ze skarbami, a kapitan piratów zabrania się zatrzymywać…"}],
 exsets:[
  {title:"Jaki to znak?",note:"Cechy z karty – wybierz znak.",items:WHO},
  {title:"Ona: rodzaj żeński",note:"Он … – Она …",items:["упрямый","щедрый","нетерпеливый","вспыльчивый","заботливый","капризный","скромный","требовательный","ревнивый","мстительный","честный","ленивый","чуткий","разносторонний","трудолюбивый","обаятельный"].map(a=>g(`Он ${a}. Она ___.`,fem(a)))},
  {title:"Przeciwieństwa",note:"Wybierz przeciwieństwo cechy.",items:ANT.map(([a,b])=>g(`${a} ↔ ___`,b))},
  {title:"Wstaw właściwą formę",note:"Uważaj na przypadek po czasowniku i przyimku.",items:[
   g("Я родился под знаком (Лев) ___.","Льва","Urodziłem się pod znakiem Lwa."),g("Она родилась под знаком (Овен) ___.","Овна","Urodziła się pod znakiem Barana."),
   g("Мой брат родился под знаком (Телец) ___.","Тельца","Mój brat urodził się pod znakiem Byka."),g("Мы оба родились под знаком (Рыбы) ___.","Рыб","Oboje urodziliśmy się pod znakiem Ryb."),
   g("Он обладает отличным (чувство) ___ юмора.","чувством","Ma świetne poczucie humoru."),g("Она склонна к (сплетни) ___.","сплетням","Ma skłonność do plotek."),
   g("На (он) ___ всегда можно рассчитывать.","него","Zawsze można na nim polegać."),g("Она очень предана (дело) ___.","делу","Jest bardzo oddana sprawie."),
   g("Мои друзья – очень (весёлый) ___ люди.","весёлые","Moi przyjaciele to bardzo weseli ludzie."),g("Говорят, что Девы – (требовательный) ___ люди.","требовательные","Mówi się, że Panny to wymagający ludzie.")]},
  {title:"Zaleta czy wada? (ćw. z 19.11)",note:"Przyporządkuj cechę: положительное czy отрицательное качество.",items:[
   ["Дружелюбный",1],["высокомерный",0],["щедрый",1],["жадный",0],["целеустремлённый",1],["упрямый",0],["жалкий",0],["уважительный",1],["равнодушный",0],["сдержанный",1],["решительный",1],
   ["расчётливый",0],["честолюбивый",1],["избалованный",0],["непредсказуемый",0],["лицемерный",0],["надёжный",1],["дипломатичный",1],["манипулятивный",0],["находчивый",1],["ответственный",1],["безответственный",0]
  ].map(([w,p])=>Object.assign(g(`${w[0].toUpperCase()+w.slice(1)} – это ___ качество.`,p?"положительное":"отрицательное"),{opts:["положительное","отрицательное"]}))},
  {title:"Antonimy (ćw. 1.2 z 19.11)",note:"Dobierz antonim z kolumny B.",items:[["Оптимистичный","пессимистичный"],["Щедрый","жадный"],["Сострадательный","равнодушный"],["Надёжный","ненадёжный"],["Сдержанный",["вспыльчивый","неуравновешенный"]],["Решительный","нерешительный"]]
   .map(([a,b])=>Object.assign(g(`${a} ↔ ___`,b),{opts:["равнодушный","ненадёжный","пессимистичный","жадный",Array.isArray(b)?b[0]:"вспыльчивый","нерешительный"]}))},
  {title:"Rekcja czasowników (ćw. z 19.11)",note:"Wstaw rzeczownik lub zaimek w odpowiednim przypadku – z przyimkiem, jeśli go brakuje.",items:[
   g("Альберт беспокоится (состояние) ___ Норы и предлагает ей кокосовый сок.","о состоянии","Albert martwi się o stan Nory i proponuje jej sok kokosowy."),
   g("Нора часто находится в стрессовом состоянии и беспокоится (своё будущее) ___.","о своём будущем","Nora często jest w stresie i martwi się o swoją przyszłość."),
   g("Овен — это предприимчивый лидер, который всегда стремится (цель) ___.","к цели","Baran to przedsiębiorczy lider, który zawsze dąży do celu."),
   g("(надёжный Телец) ___ всегда можно рассчитывать в трудную минуту.","На надёжного Тельца","Na niezawodnym Byku zawsze można polegać w trudnej chwili."),
   g("Жадный и равнодушный человек не любит сочувствовать (другие люди) ___.","другим людям","Chciwy i obojętny człowiek nie lubi współczuć innym ludziom."),
   g("Нерешительный человек жалуется на (сложная ситуация) ___.","сложную ситуацию","Niezdecydowany człowiek skarży się na trudną sytuację."),
   g("Доброжелательный человек искренне сожалеет о (свои ошибки) ___.","своих ошибках","Życzliwy człowiek szczerze żałuje swoich błędów.")]},
  {title:"Słownictwo z zajęć – co to znaczy?",note:"Wybierz rosyjskie słowo pasujące do polskiego znaczenia.",items:[
   g("chciwy, skąpy (жадный, равнодушный, сдержанный, злопамятный)","жадный"),g("obojętny (враждебный, равнодушный, расчётливый, жадный)","равнодушный"),
   g("wrogi (враждебный, уважительный, понимающий, сдержанный)","враждебный"),g("powściągliwy, opanowany (сдержанный, неуравновешенный, лицемерный, жадный)","сдержанный"),
   g("wyrachowany (расчётливый, равнодушный, злопамятный, враждебный)","расчётливый"),g("pamiętliwy (злопамятный, мстительный, понимающий, жадный)","злопамятный"),
   g("wyrozumiały (понимающий, требовательный, равнодушный, враждебный)","понимающий"),g("obłudny (лицемерный, уважительный, сдержанный, неуравновешенный)","лицемерный"),
   g("udawać (притворяться, хвастаться, выпендриваться, жаловаться)","притворяться"),g("chwalić się (хвастаться, притворяться, сожалеть, волноваться)","хвастаться"),
   g("popisywać się (выпендриваться, беспокоиться, сочувствовать, притворяться)","выпендриваться"),g("współczuć (сочувствовать, сожалеть, жаловаться, переживать)","сочувствовать"),
   g("niepokoić się (беспокоиться, хвастаться, стремиться, притворяться)","беспокоиться"),g("dążyć (стремиться, сочувствовать, жалеть, сердить)","стремиться")]},
  {title:"Uczucia i opinie – wstaw formę",note:"Uważaj na przypadek po czasowniku i przyimku.",items:[
   g("Он всегда жалуется на (ситуация) ___.","ситуацию","Zawsze skarży się na sytuację."),g("Я не жалею о (это) ___.","этом","Nie żałuję tego."),
   g("Мы очень сочувствуем (ваша семья) ___.",["вашей семье"],"Bardzo współczujemy Pana rodzinie."),g("Не беспокойся о (дети) ___.","детях","Nie martw się o dzieci."),
   g("Каждый человек стремится к (цель) ___.","цели","Każdy człowiek dąży do celu."),g("Он любит хвастаться (успехи) ___.","успехами","Lubi chwalić się sukcesami."),
   g("Я терпеть не могу (лицемерие) ___.",["лицемерие","лицемерия"],"Nie cierpię obłudy."),g("Меня раздражает его (высокомерие) ___.","высокомерие","Irytuje mnie jego wyniosłość."),
   g("Кафе находится рядом с (галерея) ___.","галереей","Kawiarnia jest obok galerii."),g("Как стресс сказывается на (здоровье) ___?","здоровье","Jak stres wpływa na zdrowie?"),
   g("Они обречены на (неудача) ___.","неудачу","Są skazani na porażkę."),g("Правительство объявило (траур) ___.","траур","Rząd ogłosił żałobę.")]},
  {title:"Przetłumacz na rosyjski",pl:true,free:true,note:"Szyk wyrazów może się różnić.",items:[
   g("Nie znoszę hipokryzji.",["Я не выношу лицемерия.","Я не выношу лицемерие.","Я терпеть не могу лицемерия.","Я терпеть не могу лицемерие."]),g("Irytuje mnie jego zachowanie.","Меня раздражает его поведение."),
   g("On tylko udaje.","Он только притворяется."),g("To jest rozpieszczone dziecko.","Это избалованный ребёнок."),g("Jest obojętny i wyrachowany.","Он равнодушный и расчётливый."),
   g("On jest uparty i niecierpliwy.","Он упрямый и нетерпеливый."),g("Ona jest bardzo hojna.","Она очень щедрая."),
   g("Można na nim polegać.","На него можно рассчитывать."),g("Jestem spod znaku Lwa.",["Я по знаку зодиака Лев.","Я Лев.","Я родился под знаком Льва.","Я родилась под знаком Льва."]),
   g("Ma poczucie humoru.",["У него есть чувство юмора.","Он обладает чувством юмора."]),g("Ona lubi plotki.",["Она склонна к сплетням.","Она любит сплетни."]),
   g("Spod jakiego jesteś znaku?",["Кто ты по знаку зодиака?","Какой у тебя знак зодиака?"]),g("To odpowiedzialny i pracowity człowiek.","Это ответственный и трудолюбивый человек.")]}
 ],
 drill:[...ADJ.map(a=>({q:a,t:"ona",a:[fem(a)]})),...Z.map(z=>({q:z[0],t:"pod znakiem …",a:[z[3]]}))],
 drillTitle:"Trening: она … / под знаком …"
});
})();
