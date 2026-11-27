import type { MorningTheme } from './morning-questions.js';

/**
 * Themes 25–60. Several are built on known reflection methods, each named in its intro:
 * Naikan (Yoshimoto Ishin), Seneca's evening review, fear-setting (Ferriss, after Seneca),
 * the miracle and scaling questions of solution-focused therapy (de Shazer, Berg), Best
 * Possible Self (Laura King), the Examen, Frankl's three paths to meaning, externalising from
 * narrative therapy (Michael White), the Proust questionnaire, closeness questions in the
 * spirit of Aron (1997), Gottman's love maps, StoryCorps-style family questions, classic
 * philosophical thought experiments and ACT values exercises. Modern lists are used for the
 * idea only; the wording is ours. Ids are stable — the rotation state refers to them.
 */
export const MORE_THEMES: MorningTheme[] = [
  // --- part a ---
  {
    id: 'naikan',
    title: { ru: 'Найкан', en: 'Naikan' },
    intro: {
      ru: 'Найкан — японская практика самоанализа, её придумал Ёсимото Исин в 1940-х. Три простых вопроса об одном человеке: что ты от него получил, что дал ему и какие хлопоты ему доставил. Вопросы — о том, кто тебя растил, и о самом близком тебе сейчас человеке.',
      en: 'Naikan is a Japanese practice of self-reflection, devised by Yoshimoto Ishin in the 1940s. Three plain questions about one person: what you received from them, what you gave them, and what trouble you caused them. The questions are about whoever raised you and about the person closest to you now.',
    },
    questions: [
      {
        id: 'naikan.1',
        text: {
          ru: 'Вспомни себя лет в семь–десять. Что мама — или тот, кто тебя растил, — делала для тебя изо дня в день?',
          en: 'Think back to when you were seven to ten. What did your mother — or whoever raised you — do for you day after day?',
        },
      },
      {
        id: 'naikan.2',
        text: {
          ru: 'А что ты сам давал ей в те годы? Пусть даже совсем немного.',
          en: 'And what did you give her in those years? Even a very little counts.',
        },
      },
      {
        id: 'naikan.3',
        text: {
          ru: 'Какие хлопоты и тревоги ты ей тогда доставлял?',
          en: 'What trouble and worry did you cause her back then?',
        },
        hint: {
          ru: 'Это не про вину. Просто посмотри на те годы её глазами.',
          en: 'This isn\'t about guilt. Just see those years through her eyes.',
        },
      },
      {
        id: 'naikan.4',
        text: {
          ru: 'Подумай о самом близком тебе сейчас человеке. Что конкретно ты получил от него за последний месяц?',
          en: 'Think of the person closest to you now. What exactly have you received from them over the last month?',
        },
      },
      {
        id: 'naikan.5',
        text: {
          ru: 'А что за тот же месяц дал ему ты?',
          en: 'And what did you give them in that same month?',
        },
      },
      {
        id: 'naikan.6',
        text: {
          ru: 'Какие хлопоты ты доставил ему за этот месяц?',
          en: 'What trouble have you caused them this month?',
        },
        hint: {
          ru: 'Без самобичевания: просто взгляни на этот месяц с его стороны.',
          en: 'No beating yourself up: just look at the month from their side.',
        },
      },
    ],
  },
  {
    id: 'review',
    title: { ru: 'Вчерашний день глазами Сенеки', en: 'Yesterday through Seneca\'s eyes' },
    intro: {
      ru: 'Сенека каждый вечер разбирал прожитый день — эту привычку он перенял у философа Секстия и описал в трактате «О гневе». Судил себя честно, но без самобичевания и заканчивал прощением. Попробуй так же, только утром и про вчера.',
      en: 'Every evening Seneca went over the day he had lived — a habit he took from the philosopher Sextius and described in "On Anger". He judged himself honestly but without self-torment, and finished with forgiveness. Try the same, only in the morning and about yesterday.',
    },
    questions: [
      {
        id: 'review.1',
        text: {
          ru: 'В чём ты вчера был хоть немного лучше, чем обычно?',
          en: 'In what way were you even a little better yesterday than usual?',
        },
        hint: {
          ru: 'Терпеливее, честнее, внимательнее — хотя бы в одном разговоре.',
          en: 'More patient, more honest, more attentive — even in a single conversation.',
        },
      },
      {
        id: 'review.2',
        text: {
          ru: 'Что ты вчера понял или узнал — пусть даже мелочь?',
          en: 'What did you realise or learn yesterday, even something small?',
        },
      },
      {
        id: 'review.3',
        text: {
          ru: 'Какой своей привычке ты вчера не поддался, хотя она звала?',
          en: 'Which of your habits did you resist yesterday, though it was calling you?',
        },
      },
      {
        id: 'review.4',
        text: {
          ru: 'Какой вчерашний момент ты сыграл бы по-другому, будь второй дубль?',
          en: 'Which moment from yesterday would you play differently if you got a second take?',
        },
      },
      {
        id: 'review.5',
        text: {
          ru: 'Если пересказать вчерашний день целиком, какой кусок тебе захочется пропустить? Почему именно его?',
          en: 'If you told the whole of yesterday, which part would you want to skip? Why that one?',
        },
      },
      {
        id: 'review.6',
        text: {
          ru: 'Что из вчерашнего ты можешь себе простить, чтобы идти дальше налегке?',
          en: 'What from yesterday can you forgive yourself for, so you can travel on lighter?',
        },
        hint: {
          ru: 'Сенека говорил себе: «Смотри, больше так не делай. На этот раз прощаю».',
          en: 'Seneca would tell himself: "See you don\'t do that again. This time I forgive you."',
        },
      },
    ],
  },
  {
    id: 'fearset',
    title: { ru: 'Страх на бумаге', en: 'Fear on paper' },
    intro: {
      ru: 'Это упражнение Тима Ферриса, а корни у него стоические: Сенека советовал заранее спокойно продумать худшее. Выбери одно дело, которое давно откладываешь, и держи его в голове. Страх, разобранный по пунктам, обычно меньше страха в тумане.',
      en: 'This exercise comes from Tim Ferriss, and its roots are Stoic: Seneca advised thinking through the worst calmly, in advance. Pick one thing you have long been putting off and keep it in mind. A fear taken apart point by point is usually smaller than a fear in the fog.',
    },
    questions: [
      {
        id: 'fearset.1',
        text: {
          ru: 'Допустим, ты за это взялся и вышло плохо. Каким был бы худший, но реалистичный исход?',
          en: 'Say you took it on and it went badly. What would the worst realistic outcome be?',
        },
        hint: {
          ru: 'Опиши его как сцену: где ты, кто рядом, что именно пошло не так.',
          en: 'Describe it as a scene: where you are, who is there, what exactly went wrong.',
        },
      },
      {
        id: 'fearset.2',
        text: {
          ru: 'Что могло бы сделать этот худший исход хоть немного менее вероятным?',
          en: 'What could make that worst outcome even a little less likely?',
        },
      },
      {
        id: 'fearset.3',
        text: {
          ru: 'А если худшее всё-таки случится — как ты стал бы всё исправлять и кто бы тебе помог?',
          en: 'And if the worst does happen, how would you put things right, and who would help you?',
        },
        hint: {
          ru: 'Вспомни, из каких передряг ты уже выбирался.',
          en: 'Remember the scrapes you have already got yourself out of.',
        },
      },
      {
        id: 'fearset.4',
        text: {
          ru: 'Что дала бы тебе даже неполная попытка взяться за это дело — если выйдет только наполовину?',
          en: 'What would even a partial attempt at it give you — if it only half works out?',
        },
      },
      {
        id: 'fearset.5',
        text: {
          ru: 'Во что тебе обойдётся, если через полгода это дело всё ещё будет лежать? А через год?',
          en: 'What will it cost you if, six months from now, it is still sitting there? And in a year?',
        },
      },
      {
        id: 'fearset.6',
        text: {
          ru: 'Представь себя через три года, а дело так и не тронуто. Что этот человек сказал бы тебе сегодняшнему?',
          en: 'Picture yourself three years from now with it still untouched. What would that person say to you today?',
        },
      },
    ],
  },
  {
    id: 'miracle',
    title: { ru: 'Вопрос о чуде', en: 'The miracle question' },
    intro: {
      ru: 'Этот вопрос придумали Стив де Шейзер и Инсу Ким Берг, основатели терапии, ориентированной на решение. Вместо того чтобы копаться в причинах проблемы, они расспрашивали, как выглядит жизнь без неё. Возьми то, что сейчас тяготит тебя больше всего.',
      en: 'This question was devised by Steve de Shazer and Insoo Kim Berg, the founders of solution-focused therapy. Instead of digging into the causes of a problem, they asked what life looks like without it. Take whatever weighs on you most right now.',
    },
    questions: [
      {
        id: 'miracle.1',
        text: {
          ru: 'Представь: ночью, пока ты спал, случилось чудо и то, что тебя тяготит, исчезло. По какому первому мелкому признаку ты утром это заметишь?',
          en: 'Imagine that overnight, while you slept, a miracle happened and what weighs on you was gone. What is the first small sign in the morning that tells you?',
        },
        hint: {
          ru: 'Чем мельче, тем лучше: как встал, что сделал первым, с каким лицом.',
          en: 'The smaller the better: how you get up, what you do first, your expression.',
        },
      },
      {
        id: 'miracle.2',
        text: {
          ru: 'Кто первым заметил бы, что с тобой что-то изменилось, — даже если ты никому не сказал? Что бы он увидел?',
          en: 'Who would be first to notice something had changed in you, even if you told no one? What would they see?',
        },
      },
      {
        id: 'miracle.3',
        text: {
          ru: 'Когда это тяготит тебя меньше обычного — хотя бы на час? Что в такие моменты по-другому?',
          en: 'When does it weigh on you less than usual, even for an hour? What is different at those times?',
        },
      },
      {
        id: 'miracle.4',
        text: {
          ru: 'Возьми то, что тебя тяготит. По шкале от 0 до 10, где 10 — этого больше нет, а 0 — хуже некуда, где ты сейчас?',
          en: 'Take what weighs on you. On a scale of 0 to 10, where 10 means it is gone and 0 means it couldn\'t be worse, where are you now?',
        },
      },
      {
        id: 'miracle.5',
        text: {
          ru: 'Почему не ниже? Что уже работает и держит тебя на этой цифре?',
          en: 'Why not lower? What is already working and keeping you at that number?',
        },
        hint: {
          ru: 'Ответ на этот вопрос — то, на что ты уже опираешься.',
          en: 'The answer to this one is what you are already standing on.',
        },
      },
      {
        id: 'miracle.6',
        text: {
          ru: 'Каким был бы твой день, если бы цифра стала на единицу больше? Что изменилось бы первым?',
          en: 'What would your day be like if the number went up by one? What would change first?',
        },
      },
    ],
  },
  {
    id: 'bestself',
    title: { ru: 'Лучшая версия будущего', en: 'Your best possible future' },
    intro: {
      ru: 'Это упражнение придумала психолог Лора Кинг в 2001 году: представить будущее, в котором всё сложилось так хорошо, как только реально могло. Оказалось, это заметно поднимает настроение. Перенесись на пять лет вперёд и рассмотри подробности.',
      en: 'Psychologist Laura King devised this exercise in 2001: picture a future in which everything has gone as well as it realistically could. It proved to lift people\'s mood noticeably. Move five years ahead and look at the details.',
    },
    questions: [
      {
        id: 'bestself.1',
        text: {
          ru: 'Через пять лет всё сложилось хорошо. Как начинается твоё обычное утро — где ты просыпаешься, что видишь, что делаешь первым?',
          en: 'Five years on, things have gone well. How does an ordinary morning begin — where do you wake up, what do you see, what do you do first?',
        },
        hint: {
          ru: 'Не праздник, а самый обычный будний день.',
          en: 'Not a holiday — just an ordinary weekday.',
        },
      },
      {
        id: 'bestself.2',
        text: {
          ru: 'С кем ты проводишь вечер пятницы в том хорошем будущем? О чём вы говорите?',
          en: 'Who do you spend Friday evening with in that good future? What do you talk about?',
        },
      },
      {
        id: 'bestself.3',
        text: {
          ru: 'Как ты чувствуешь себя в теле через пять лет, если всё пошло хорошо? Что ты можешь такого, чего не можешь сейчас?',
          en: 'How does your body feel five years on, if things went well? What can you do that you can\'t do now?',
        },
      },
      {
        id: 'bestself.4',
        text: {
          ru: 'Через пять лет, когда всё сложилось хорошо, чем ты занят? Опиши один рабочий час: что перед тобой, что получается.',
          en: 'Five years on, with things gone well, what do you do? Describe one working hour: what is in front of you, what is coming together.',
        },
      },
      {
        id: 'bestself.5',
        text: {
          ru: 'Что из того хорошего будущего уже есть в твоей жизни — хотя бы кусочком?',
          en: 'What of that good future is already in your life, even a small piece?',
        },
      },
      {
        id: 'bestself.6',
        text: {
          ru: 'Какая твоя сильная сторона приведёт тебя туда? Где она уже тебя выручала?',
          en: 'Which of your strengths will get you there? Where has it already come to your rescue?',
        },
      },
    ],
  },
  {
    id: 'examen',
    title: { ru: 'Оглянуться с благодарностью', en: 'Looking back with gratitude' },
    intro: {
      ru: 'Это старая христианская практика пересмотра дня, её описал Игнатий Лойола в XVI веке; и в православии принято перед сном вспоминать прожитый день. Сначала благодарность, потом честный взгляд на прожитое. Можно делать это с молитвой, а можно просто спокойно оглянуться на вчера.',
      en: 'This is an old Christian practice of reviewing the day, set down by Ignatius of Loyola in the sixteenth century; Orthodox tradition also keeps the habit of recalling the day before sleep. Gratitude first, then an honest look at what was lived. You can do it as a prayer, or simply as a calm look back at yesterday.',
    },
    questions: [
      {
        id: 'examen.1',
        text: {
          ru: 'Что вчера пришло к тебе даром — то, чего ты не зарабатывал и не просил?',
          en: 'What came to you yesterday as a gift — something you didn\'t earn or ask for?',
        },
      },
      {
        id: 'examen.2',
        text: {
          ru: 'Какой момент вчера был самым светлым — когда ты чувствовал себя живее всего?',
          en: 'Which moment yesterday was the brightest — when you felt most alive?',
        },
      },
      {
        id: 'examen.3',
        text: {
          ru: 'А какой момент был самым тяжёлым — когда ты словно отдалился от себя, от людей или от Бога?',
          en: 'And which moment was the heaviest — when you seemed to drift away from yourself, from others, or from God?',
        },
      },
      {
        id: 'examen.4',
        text: {
          ru: 'О ком из вчерашнего дня тебе хочется подумать с теплом — или помолиться за него?',
          en: 'Who from yesterday would you like to think of warmly — or pray for?',
        },
      },
      {
        id: 'examen.5',
        text: {
          ru: 'За что из вчерашнего ты хотел бы попросить прощения — у человека, у Бога или у себя?',
          en: 'What from yesterday would you like to ask forgiveness for — from someone, from God, or from yourself?',
        },
        hint: {
          ru: 'Не чтобы казнить себя, а чтобы стало легче.',
          en: 'Not to punish yourself, but so that it gets lighter.',
        },
      },
      {
        id: 'examen.6',
        text: {
          ru: 'Что тебе больше всего нужно сегодня — терпение, ясность, силы, мир в душе? О чём ты попросил бы?',
          en: 'What do you need most today — patience, clarity, strength, peace of mind? What would you ask for?',
        },
        hint: {
          ru: 'Попросить можно у Бога, а можно просто назвать это для себя.',
          en: 'You can ask God, or simply name it for yourself.',
        },
      },
    ],
  },
  {
    id: 'meaning',
    title: { ru: 'Смысл по Франклу', en: 'Meaning, after Frankl' },
    intro: {
      ru: 'Психиатр Виктор Франкл, прошедший концлагеря, писал, что смысл находят тремя путями: в том, что делаешь, в том, что любишь, и в том, как встречаешь то, чего не изменить. Эти вопросы — по его следам.',
      en: 'Psychiatrist Viktor Frankl, who survived the concentration camps, wrote that meaning is found in three ways: in what you do, in what you love, and in how you meet what cannot be changed. These questions follow his path.',
    },
    questions: [
      {
        id: 'meaning.1',
        text: {
          ru: 'Что ты сделал в жизни такого, что без тебя просто не появилось бы?',
          en: 'What have you done in your life that simply wouldn\'t exist without you?',
        },
        hint: {
          ru: 'Не обязательно большое: вещь, помощь, традиция, чей-то хороший день.',
          en: 'It needn\'t be big: an object, some help, a tradition, someone\'s good day.',
        },
      },
      {
        id: 'meaning.2',
        text: {
          ru: 'Какой человек, место или минута красоты сделали твою жизнь богаче просто тем, что ты их встретил?',
          en: 'Which person, place or moment of beauty made your life richer simply because you came across them?',
        },
      },
      {
        id: 'meaning.3',
        text: {
          ru: 'Какое трудное время, которое нельзя было изменить, ты прожил так, что можешь за это себя уважать?',
          en: 'Which hard time that couldn\'t be changed did you get through in a way you can respect yourself for?',
        },
        hint: {
          ru: 'Франкл называл это последней свободой человека — выбирать своё отношение.',
          en: 'Frankl called it the last human freedom: choosing your attitude.',
        },
      },
      {
        id: 'meaning.4',
        text: {
          ru: 'Кого ты любишь так, что в этом уже есть смысл, что бы ещё ни сложилось в жизни?',
          en: 'Whom do you love in a way that already gives life meaning, whatever else does or doesn\'t work out?',
        },
      },
      {
        id: 'meaning.5',
        text: {
          ru: 'Что в твоей жизни сейчас нельзя изменить? Каким ты хочешь быть рядом с этим?',
          en: 'What in your life right now can\'t be changed? Who do you want to be alongside it?',
        },
      },
      {
        id: 'meaning.6',
        text: {
          ru: 'Франкл предлагал спрашивать не «чего я жду от жизни», а «чего жизнь ждёт от меня». Чего она ждёт от тебя сейчас?',
          en: 'Frankl suggested asking not "what do I expect from life?" but "what does life expect from me?" What does it expect of you now?',
        },
      },
    ],
  },
  {
    id: 'character',
    title: { ru: 'Проблема как персонаж', en: 'The problem as a character' },
    intro: {
      ru: 'В нарративной терапии Майкла Уайта трудность выносят наружу и говорят о ней как о ком-то третьем. Выбери то, что мешает тебе снова и снова, — тревогу, откладывание, бесконечную ленту, обиду — и дай этому имя. Так проще его разглядеть.',
      en: 'In Michael White\'s narrative therapy, a difficulty is moved outside the person and talked about as a third party. Pick something that gets in your way again and again — worry, putting things off, endless scrolling, resentment — and give it a name. That makes it easier to see clearly.',
    },
    questions: [
      {
        id: 'character.1',
        text: {
          ru: 'Если бы эта трудность была персонажем, как бы ты его назвал? Как он выглядит?',
          en: 'If this difficulty were a character, what would you call it? What does it look like?',
        },
        hint: {
          ru: 'Имя может быть смешным: Завтрашник, Листун, Шептун.',
          en: 'The name can be silly: Mr Tomorrow, the Scroller, the Whisperer.',
        },
      },
      {
        id: 'character.2',
        text: {
          ru: 'Что он тебе нашёптывает? Какими словами уговаривает?',
          en: 'What does it whisper to you? What words does it use to talk you round?',
        },
      },
      {
        id: 'character.3',
        text: {
          ru: 'Когда он сильнее всего — в какое время, в каком настроении, рядом с кем?',
          en: 'When is it strongest — at what time, in what mood, around whom?',
        },
      },
      {
        id: 'character.4',
        text: {
          ru: 'Когда ты в последний раз обыграл этого персонажа, пусть даже в мелочи? Как тебе это удалось?',
          en: 'When did you last get the better of this character, even in something small? How did you manage it?',
        },
      },
      {
        id: 'character.5',
        text: {
          ru: 'Чего он на самом деле добивается? Может, он по-своему пытается тебя от чего-то уберечь?',
          en: 'What is it really after? Could it be trying, in its own way, to protect you from something?',
        },
      },
      {
        id: 'character.6',
        text: {
          ru: 'Что бы ты ему сказал, если бы он сидел напротив тебя за столом?',
          en: 'What would you say to it if it were sitting across the table from you?',
        },
        hint: {
          ru: 'Можно спокойно, можно жёстко, можно с юмором — как тебе честнее.',
          en: 'Calmly, firmly or with humour — whichever feels most honest.',
        },
      },
    ],
  },
  {
    id: 'proust',
    title: { ru: 'Анкета Пруста', en: 'The Proust questionnaire' },
    intro: {
      ru: 'Это салонная игра XIX века: друзья записывали в альбом ответы на одни и те же вопросы. Марсель Пруст заполнил такую анкету подростком и ещё раз в двадцать лет. Интересно, что ответил бы ты — и что ответил бы лет десять назад.',
      en: 'It is a nineteenth-century parlour game: friends wrote their answers to the same questions in an album. Marcel Proust filled one in as a teenager and again at twenty. It is worth seeing what you would answer — and what you would have said ten years ago.',
    },
    questions: [
      {
        id: 'proust.1',
        text: {
          ru: 'Какое качество ты больше всего ценишь в людях?',
          en: 'Which quality do you value most in people?',
        },
      },
      {
        id: 'proust.2',
        text: {
          ru: 'Каким ты представляешь себе совершенное счастье?',
          en: 'What is your idea of perfect happiness?',
        },
      },
      {
        id: 'proust.3',
        text: {
          ru: 'Какая главная черта твоего характера?',
          en: 'What is the main trait of your character?',
        },
        hint: {
          ru: 'Та, что назвали бы другие, или та, о которой знаешь только ты?',
          en: 'The one others would name, or the one only you know about?',
        },
      },
      {
        id: 'proust.4',
        text: {
          ru: 'Каким даром ты хотел бы обладать?',
          en: 'Which gift would you most like to have?',
        },
      },
      {
        id: 'proust.5',
        text: {
          ru: 'Какой недостаток ты прощаешь легче всего — другим и себе?',
          en: 'Which fault do you forgive most easily — in others and in yourself?',
        },
      },
      {
        id: 'proust.6',
        text: {
          ru: 'Какой у тебя девиз?',
          en: 'What is your motto?',
        },
        hint: {
          ru: 'Если готового нет — какую фразу ты чаще всего повторяешь себе?',
          en: 'If you don\'t have one, which phrase do you say to yourself most often?',
        },
      },
    ],
  },
  // --- part b ---
  {
    id: 'together',
    title: { ru: 'Вопросы на двоих', en: 'Questions for two' },
    intro: {
      ru: 'В 1997 году психолог Артур Арон показал, что близость растёт, когда двое по очереди и понемногу открываются друг другу — от простого к личному. Эти вопросы — в том же духе. Ответь на них сам, а вечером, если захочется, задай те же вопросы близкому человеку.',
      en: 'In 1997 the psychologist Arthur Aron showed that closeness grows when two people open up to each other in turns, a little at a time, from the easy to the personal. These questions are in that spirit. Answer them yourself, and in the evening, if you like, ask your partner the same.',
    },
    questions: [
      {
        id: 'together.1',
        text: {
          ru: 'Какая мелочь может поднять тебе настроение на целый день?',
          en: 'What small thing can lift your mood for a whole day?',
        },
        hint: {
          ru: 'Запах, песня, чьё-то сообщение, погода — что угодно.',
          en: 'A smell, a song, a message from someone, the weather — anything.',
        },
      },
      {
        id: 'together.2',
        text: {
          ru: 'Какой момент из прошлого года ты бы с радостью прожил ещё раз?',
          en: 'Which moment from the past year would you gladly live through again?',
        },
      },
      {
        id: 'together.3',
        text: {
          ru: 'Какая песня, фильм или книга многое рассказала бы о тебе — если понять, почему она тебе дорога?',
          en: 'Which song, film or book would say a lot about you, once someone understood why it matters to you?',
        },
      },
      {
        id: 'together.4',
        text: {
          ru: 'Что может тебя растрогать, хотя по тебе и не скажешь?',
          en: 'What can move you, even though no one would guess it from looking at you?',
        },
      },
      {
        id: 'together.5',
        text: {
          ru: 'Когда ты в последний раз чувствовал, что тебя по-настоящему поняли? Что для этого сделал другой человек?',
          en: 'When did you last feel truly understood? What did the other person do to get there?',
        },
      },
      {
        id: 'together.6',
        text: {
          ru: 'Что о себе тебе до сих пор трудно рассказывать — даже тому, кому доверяешь? Отчего так?',
          en: 'What about yourself is still hard to talk about, even with someone you trust? Why is that?',
        },
        hint: {
          ru: 'Можно не называть, что именно. Хватит и «почему».',
          en: 'You don\'t have to name what it is. The "why" is enough.',
        },
      },
    ],
  },
  {
    id: 'lovemap',
    title: { ru: 'Карта близкого человека', en: 'A map of someone close' },
    intro: {
      ru: 'У психолога Джона Готтмана есть понятие «карта любви»: насколько хорошо ты знаешь, чем живёт близкий человек прямо сейчас. Люди меняются понемногу, и карта, нарисованная в начале, со временем устаревает.',
      en: 'The psychologist John Gottman calls it a "love map": how well you know what is going on in your partner\'s inner world right now. People change gradually, and a map drawn at the start slowly goes out of date.',
    },
    questions: [
      {
        id: 'lovemap.1',
        text: {
          ru: 'Что на этой неделе порадовало близкого тебе человека больше всего?',
          en: 'What made the person close to you happiest this week?',
        },
        hint: {
          ru: 'Если не знаешь наверняка — в этом и смысл. Спроси сегодня.',
          en: 'If you\'re not sure, that\'s the point. Ask today.',
        },
      },
      {
        id: 'lovemap.2',
        text: {
          ru: 'Кто сейчас его самые близкие люди, кроме тебя? О ком из них он рассказывает чаще всего?',
          en: 'Who are the people closest to them right now, apart from you? Who do they talk about most?',
        },
      },
      {
        id: 'lovemap.3',
        text: {
          ru: 'Что его сейчас тревожит больше всего? Когда вы в последний раз об этом говорили?',
          en: 'What worries them most at the moment? When did you last talk about it?',
        },
      },
      {
        id: 'lovemap.4',
        text: {
          ru: 'Чем бы он с радостью занялся, если бы мог выбрать что угодно?',
          en: 'What would they love to do if they could choose anything at all?',
        },
        hint: {
          ru: 'Поездка, учёба, своё дело, пустяк — у каждого есть своё «когда-нибудь».',
          en: 'A trip, studying, a project of their own, something small: everyone has a "someday".',
        },
      },
      {
        id: 'lovemap.5',
        text: {
          ru: 'На что он сейчас надеется — в работе, в жизни, в вас двоих?',
          en: 'What are they hoping for now — in work, in life, in the two of you?',
        },
      },
      {
        id: 'lovemap.6',
        text: {
          ru: 'Чем он в себе гордится больше всего? Знает ли он, что ты это видишь?',
          en: 'What are they most proud of in themselves? Do they know that you see it?',
        },
      },
    ],
  },
  {
    id: 'stories',
    title: { ru: 'Истории семьи', en: 'Family stories' },
    intro: {
      ru: 'В американском проекте StoryCorps люди садятся с родными и записывают разговор об их жизни. Голос и историю человека потом не восстановишь ни по фотографиям, ни по документам. Эти вопросы — про то, что ты знаешь о жизни своих родных и о чём ещё не спросил.',
      en: 'In the American project StoryCorps, people sit down with their relatives and record a conversation about their lives. A person\'s voice and story can\'t be rebuilt later from photos or documents. These questions are about what you know of your family\'s lives, and what you haven\'t asked yet.',
    },
    questions: [
      {
        id: 'stories.1',
        text: {
          ru: 'Как познакомились твои родители? Насколько подробно ты знаешь эту историю?',
          en: 'How did your parents meet? How much of that story do you actually know?',
        },
        hint: { ru: 'А бабушки с дедушками?', en: 'And your grandparents?' },
      },
      {
        id: 'stories.2',
        text: {
          ru: 'Какую историю в вашей семье пересказывают чаще всего? Почему, думаешь, именно её?',
          en: 'Which story gets retold most often in your family? Why that one, do you think?',
        },
      },
      {
        id: 'stories.3',
        text: {
          ru: 'Какая вещь в вашей семье хранит историю, которую ты знаешь лишь наполовину?',
          en: 'What object in your family carries a story you only half know?',
        },
      },
      {
        id: 'stories.4',
        text: {
          ru: 'Какими были твои родители в твоём возрасте? Что ты об этом знаешь — и чего не знаешь?',
          en: 'What were your parents like at your age? What do you know about that, and what don\'t you?',
        },
      },
      {
        id: 'stories.5',
        text: {
          ru: 'Через какое самое трудное время прошли твои родные? Что ты знаешь о том, как они его выдержали?',
          en: 'What was the hardest time your family went through? What do you know about how they got through it?',
        },
      },
      {
        id: 'stories.6',
        text: {
          ru: 'Чью историю в семье ты хотел бы записать, пока её ещё есть кому рассказать?',
          en: 'Whose story in your family would you want to record while there is still someone to tell it?',
        },
        hint: { ru: 'И с какого вопроса ты бы начал?', en: 'And what would your first question be?' },
      },
    ],
  },
  {
    id: 'parentsnow',
    title: { ru: 'Родители сейчас', en: 'Your parents now' },
    intro: {
      ru: 'Детство давно позади, а отношения с родителями продолжаются — уже между взрослыми людьми. Родители стареют, кто-то смягчается, роли понемногу меняются местами. Эти вопросы — про то, какие вы сейчас.',
      en: 'Childhood is long behind you, but the relationship with your parents goes on, now between adults. Parents age, some soften, and roles slowly swap places. These questions are about where you stand with each other now.',
    },
    questions: [
      {
        id: 'parentsnow.1',
        text: {
          ru: 'С каким чувством ты обычно заканчиваешь разговор с родителями?',
          en: 'What feeling are you usually left with when a conversation with your parents ends?',
        },
        hint: {
          ru: 'Тепло, усталость, вина, раздражение — или всё сразу.',
          en: 'Warmth, tiredness, guilt, irritation — or all of them at once.',
        },
      },
      {
        id: 'parentsnow.2',
        text: {
          ru: 'Что между вами стало легче, чем было раньше? А что — труднее?',
          en: 'What has become easier between you than it used to be? And what has become harder?',
        },
      },
      {
        id: 'parentsnow.3',
        text: {
          ru: 'Как ты сейчас заботишься о родителях? Что из этого им, по-твоему, нужнее всего?',
          en: 'How do you look after your parents these days? Which part of it do you think they need most?',
        },
      },
      {
        id: 'parentsnow.4',
        text: {
          ru: 'Чего тебе хотелось бы от родителей сейчас, когда ты сам взрослый?',
          en: 'What would you like from your parents now that you are an adult yourself?',
        },
        hint: {
          ru: 'Совета, интереса, спокойствия — или чтобы просто спросили, как ты.',
          en: 'Advice, interest, calm — or simply being asked how you are.',
        },
      },
      {
        id: 'parentsnow.5',
        text: {
          ru: 'Что о тебе сегодняшнем родители не знают — а тебе хотелось бы, чтобы знали?',
          en: 'What don\'t your parents know about who you are today that you wish they did?',
        },
      },
      {
        id: 'parentsnow.6',
        text: {
          ru: 'Что ты им уже тихо простил, так и не сказав об этом?',
          en: 'What have you already quietly forgiven them for, without ever saying so?',
        },
      },
    ],
  },
  {
    id: 'friends',
    title: { ru: 'Дружба', en: 'Friendship' },
    intro: {
      ru: 'В детстве друзья появляются сами: двор, класс, лагерь. Во взрослой жизни дружба держится только на том, что вы оба её хотите. Эти вопросы — про твоих друзей и про то, какой друг ты сам.',
      en: 'In childhood, friends simply turn up: the yard, the class, summer camp. In adult life a friendship rests only on both of you wanting it. These questions are about your friends, and about what kind of friend you are.',
    },
    questions: [
      {
        id: 'friends.1',
        text: {
          ru: 'С кем ты дружишь дольше всех? Что держит эту дружбу столько лет?',
          en: 'Who is your oldest friend? What has kept that friendship going all these years?',
        },
      },
      {
        id: 'friends.2',
        text: {
          ru: 'Кого ты называешь другом, а кого — хорошим знакомым? Где для тебя эта граница?',
          en: 'Whom do you call a friend, and whom a good acquaintance? Where is that line for you?',
        },
      },
      {
        id: 'friends.3',
        text: {
          ru: 'Когда ты в последний раз подружился с кем-то новым? Как это вышло?',
          en: 'When did you last make a new friend? How did it happen?',
        },
        hint: {
          ru: 'Если давно — что тогда было иначе, чем сейчас?',
          en: 'If it was long ago — what was different back then?',
        },
      },
      {
        id: 'friends.4',
        text: {
          ru: 'Что бы ты хотел однажды сделать вместе с друзьями — пусть даже это звучит по-детски?',
          en: 'What would you like to do with your friends someday, even if it sounds childish?',
        },
      },
      {
        id: 'friends.5',
        text: {
          ru: 'Какая дружба у тебя тихо сошла на нет? Что тогда случилось — или как раз ничего не случилось?',
          en: 'Which friendship of yours quietly faded? What happened — or was it that nothing happened?',
        },
      },
      {
        id: 'friends.6',
        text: {
          ru: 'Какой из тебя друг? За что друзья тебя ценят — и чего им, может быть, от тебя не хватает?',
          en: 'What kind of friend are you? What do your friends value in you, and what might they miss from you?',
        },
      },
    ],
  },
  {
    id: 'helping',
    title: { ru: 'Помогать', en: 'Helping' },
    intro: {
      ru: 'От помощи часто становится лучше не только тому, кому помогли, но и тому, кто помогает. Но давать и принимать её каждый умеет по-своему. Эти вопросы — про то, как это устроено у тебя.',
      en: 'Helping often does good not only to the person helped but to the one helping too. Yet everyone gives and receives help in their own way. These questions are about how it works for you.',
    },
    questions: [
      {
        id: 'helping.1',
        text: {
          ru: 'Когда ты в последний раз помог кому-то без просьбы? Что тебя подтолкнуло?',
          en: 'When did you last help someone without being asked? What moved you to do it?',
        },
      },
      {
        id: 'helping.2',
        text: {
          ru: 'Какую помощь тебе легко давать, а какую — трудно?',
          en: 'What kind of help is easy for you to give, and what kind is hard?',
        },
        hint: {
          ru: 'Деньги, время, совет, руки, просто выслушать.',
          en: 'Money, time, advice, a pair of hands, simply listening.',
        },
      },
      {
        id: 'helping.3',
        text: {
          ru: 'Что тебе проще отдать — деньги или время? Как думаешь, почему?',
          en: 'Which is easier for you to give — money or time? Why do you think that is?',
        },
      },
      {
        id: 'helping.4',
        text: {
          ru: 'Каково тебе принимать помощь? Когда ты в последний раз позволил кому-то помочь себе?',
          en: 'How does it feel to accept help? When did you last let someone help you?',
        },
        hint: {
          ru: 'Посмотри, что мешает: гордость, страх быть должным, неловкость.',
          en: 'Notice what gets in the way: pride, fear of owing, awkwardness.',
        },
      },
      {
        id: 'helping.5',
        text: {
          ru: 'Кому ты сейчас нужен — может быть, больше, чем замечаешь?',
          en: 'Who needs you right now — perhaps more than you notice?',
        },
      },
      {
        id: 'helping.6',
        text: {
          ru: 'Какая чужая беда или какое общее дело задевает тебя сильнее других? Чем бы ты хотел тут помочь?',
          en: 'What trouble in the world, or what shared cause, moves you more than others? How would you like to help there?',
        },
      },
    ],
  },
  {
    id: 'forgive',
    title: { ru: 'Прощение', en: 'Forgiveness' },
    intro: {
      ru: 'Прощение — одно из самых трудных дел и одно из самых освобождающих, и каждый понимает его по-своему. Эти вопросы — про то, как оно получается у тебя: с другими людьми и с самим собой.',
      en: 'Forgiveness is one of the hardest things to do and one of the most freeing, and everyone understands it differently. These questions are about how it goes for you, with other people and with yourself.',
    },
    questions: [
      {
        id: 'forgive.1',
        text: {
          ru: 'Что для тебя значит «простить»? Забыть, перестать злиться, снова доверять — или что-то ещё?',
          en: 'What does "forgiving" mean to you? Forgetting, no longer being angry, trusting again — or something else?',
        },
      },
      {
        id: 'forgive.2',
        text: {
          ru: 'Вспомни человека, которого ты однажды простил по-настоящему. Что тогда помогло?',
          en: 'Think of someone you once truly forgave. What helped then?',
        },
      },
      {
        id: 'forgive.3',
        text: {
          ru: 'Чего ты обычно ждёшь, прежде чем простить: извинений, времени, того, что человек поймёт?',
          en: 'What do you usually wait for before you forgive: an apology, time, the other person understanding?',
        },
      },
      {
        id: 'forgive.4',
        text: {
          ru: 'Когда ты в последний раз сам просил прощения — вслух, словами? Каково это было?',
          en: 'When did you last ask for forgiveness yourself — out loud, in words? What was it like?',
        },
      },
      {
        id: 'forgive.5',
        text: {
          ru: 'Что ты однажды всё-таки простил себе? Как ты к этому пришёл?',
          en: 'What have you, in the end, forgiven yourself for? How did you get there?',
        },
        hint: {
          ru: 'Иногда это видно только задним числом.',
          en: 'Sometimes you only see it in hindsight.',
        },
      },
      {
        id: 'forgive.6',
        text: {
          ru: 'Где то, что ты так и не простил, напоминает о себе в обычный день?',
          en: 'Where does something you haven\'t forgiven show up in an ordinary day?',
        },
        hint: {
          ru: 'Мысли перед сном, тон в разговоре, напряжение в теле.',
          en: 'Thoughts before sleep, a tone in conversation, tension in the body.',
        },
      },
    ],
  },
  {
    id: 'humor',
    title: { ru: 'Юмор', en: 'Humour' },
    intro: {
      ru: 'Юмор помогает сблизиться, выдержать трудное, а иногда — держать других на расстоянии. По тому, над чем человек смеётся, о нём можно узнать очень много.',
      en: 'Humour helps people get close, helps them bear what is hard, and sometimes keeps others at a distance. What a person laughs at says a great deal about them.',
    },
    questions: [
      {
        id: 'humor.1',
        text: {
          ru: 'Что тебя смешит сильнее всего? Какой юмор попадает точно в тебя?',
          en: 'What makes you laugh hardest? What kind of humour hits you exactly?',
        },
        hint: {
          ru: 'Абсурд, игра слов, ирония, нелепые ситуации?',
          en: 'The absurd, wordplay, irony, ridiculous situations?',
        },
      },
      {
        id: 'humor.2',
        text: {
          ru: 'Есть ли у тебя с кем-то шутки, понятные только вам двоим? Откуда они взялись?',
          en: 'Do you share jokes with someone that only the two of you understand? Where did they come from?',
        },
      },
      {
        id: 'humor.3',
        text: {
          ru: 'Как шутили в твоей семье? Над чем там можно было смеяться, а над чем — нет?',
          en: 'How did people joke in your family? What could you laugh about there, and what not?',
        },
      },
      {
        id: 'humor.4',
        text: {
          ru: 'Когда смех помог тебе пережить что-то тяжёлое? Что тогда было смешного?',
          en: 'When did laughter help you get through something heavy? What was funny back then?',
        },
      },
      {
        id: 'humor.5',
        text: {
          ru: 'Вспомни свою шутку, после которой кому-то стало не до смеха. Как ты это заметил?',
          en: 'Remember a joke of yours that left someone not laughing at all. How did you notice?',
        },
        hint: {
          ru: 'И чем она отличалась от шуток, которые сближают?',
          en: 'And how was it different from the jokes that bring people closer?',
        },
      },
      {
        id: 'humor.6',
        text: {
          ru: 'Над чем в себе ты смеёшься чаще всего? Как бы это прозвучало, если сказать всерьёз?',
          en: 'What do you laugh at in yourself most often? How would it sound if you said it seriously?',
        },
      },
    ],
  },
  {
    id: 'alone',
    title: { ru: 'Уединение и одиночество', en: 'Solitude and loneliness' },
    intro: {
      ru: 'Быть одному и быть одиноким — разные вещи. Первое может наполнять, второе опустошает — и случается даже среди людей. Эти вопросы — про то и другое в твоей жизни.',
      en: 'Being alone and being lonely are different things. The first can fill you up; the second drains you, and it can happen even among people. These questions are about both in your life.',
    },
    questions: [
      {
        id: 'alone.1',
        text: {
          ru: 'Что ты обычно делаешь, когда остаёшься совсем один — без дел и без людей?',
          en: 'What do you usually do when you are completely on your own, with no tasks and no people?',
        },
      },
      {
        id: 'alone.2',
        text: {
          ru: 'Сколько уединения тебе нужно в неделю, чтобы чувствовать себя собой? Хватает ли его сейчас?',
          en: 'How much solitude do you need in a week to feel like yourself? Are you getting enough of it now?',
        },
      },
      {
        id: 'alone.3',
        text: {
          ru: 'После какого времени наедине ты возвращаешься отдохнувшим, а после какого — опустошённым?',
          en: 'After what kind of time alone do you come back rested, and after what kind drained?',
        },
        hint: {
          ru: 'Сравни: что было вокруг, сколько длилось, был ли рядом экран.',
          en: 'Compare: what was around you, how long it lasted, whether a screen was involved.',
        },
      },
      {
        id: 'alone.4',
        text: {
          ru: 'Когда тебе одиноко, чего именно не хватает? Голоса, прикосновения, того, кто поймёт?',
          en: 'When you feel lonely, what exactly is missing? A voice, a touch, someone who understands?',
        },
      },
      {
        id: 'alone.5',
        text: {
          ru: 'Когда ты чувствовал себя одиноким среди людей — в компании, на празднике, рядом с близким?',
          en: 'When have you felt lonely among people — in a group, at a celebration, next to someone close?',
        },
      },
      {
        id: 'alone.6',
        text: {
          ru: 'Чего бы тебе не хватало, если бы ты никогда не оставался один?',
          en: 'What would you miss if you were never alone?',
        },
        hint: {
          ru: 'Тишины, своих мыслей, возможности ни под кого не подстраиваться.',
          en: 'Quiet, your own thoughts, not having to adjust to anyone.',
        },
      },
    ],
  },
  // --- part c ---
  {
    id: 'thought',
    title: { ru: 'Мысленные эксперименты', en: 'Thought experiments' },
    intro: {
      ru: 'Философы любят невозможные ситуации: в них лучше видно, чем ты дорожишь на самом деле. Здесь шесть классических мысленных экспериментов — от кольца Гига у Платона до машины опыта Роберта Нозика, — примеренных на себя.',
      en: 'Philosophers love impossible situations: they make it easier to see what you actually value. Here are six classic thought experiments, from Plato\'s ring of Gyges to Robert Nozick\'s experience machine, tried on for size.',
    },
    questions: [
      {
        id: 'thought.1',
        text: {
          ru: 'Если бы можно было на год поменяться жизнью с кем-то — с кем? И по чему из своей ты заскучал бы первым?',
          en: 'If you could swap lives with someone for a year, who would it be? And what from your own life would you miss first?',
        },
      },
      {
        id: 'thought.2',
        text: {
          ru: 'Ницше предлагал представить, что эту жизнь придётся прожить снова, день в день, и так без конца. Какой день ты повторил бы с радостью?',
          en: 'Nietzsche asked us to imagine living this exact life again, day for day, endlessly. Which day would you gladly live again?',
        },
        hint: {
          ru: 'Он может быть совсем обычным.',
          en: 'It can be a perfectly ordinary one.',
        },
      },
      {
        id: 'thought.3',
        text: {
          ru: 'Представь, что сегодня последний день. Хотел бы ты делать то, что на него запланировано? Что бы ты оставил?',
          en: 'Imagine today is your last day. Would you want to do what you have planned for it? What would you keep?',
        },
        hint: {
          ru: 'Если ответ «нет» много дней подряд — это тоже стоит заметить.',
          en: 'If the answer is "no" many days in a row, that is worth noticing too.',
        },
      },
      {
        id: 'thought.4',
        text: {
          ru: 'У Платона есть кольцо, которое делает невидимым. Что в твоём поведении осталось бы прежним, если бы никто и никогда не узнал?',
          en: 'Plato tells of a ring that makes you invisible. What in how you act would stay the same if no one could ever find out?',
        },
        hint: {
          ru: 'То, что останется, — это ты без зрителей.',
          en: 'Whatever stays is you without an audience.',
        },
      },
      {
        id: 'thought.5',
        text: {
          ru: 'Возьми выбор, над которым ты сейчас думаешь, и посмотри на него из восьмидесяти лет. О каком варианте ты тогда жалел бы меньше?',
          en: 'Take a choice you are weighing now and look at it from age eighty. Which option would you regret less then?',
        },
      },
      {
        id: 'thought.6',
        text: {
          ru: 'Представь машину, которая до конца жизни даёт идеальные переживания, неотличимые от настоящих. Ты подключился бы? Что удерживает?',
          en: 'Imagine a machine that gives you perfect experiences for the rest of your life, indistinguishable from real ones. Would you plug in? What holds you back?',
        },
        hint: {
          ru: 'То, что удерживает, и есть важное для тебя сверх удовольствия.',
          en: 'Whatever holds you back is what matters to you beyond pleasure.',
        },
      },
    ],
  },
  {
    id: 'decade',
    title: { ru: 'Раз в десять лет', en: 'Once a decade' },
    intro: {
      ru: 'Десять лет — достаточно долго, чтобы стать немного другим человеком, и достаточно коротко, чтобы помнить, каким ты был. Некоторые люди, например Стеф Анго, раз в десятилетие отвечают себе на один и тот же список вопросов. Вот несколько в таком духе.',
      en: 'Ten years is long enough to become a slightly different person and short enough to remember who you were. Some people, Steph Ango among them, answer the same list of questions once a decade. Here are a few in that spirit.',
    },
    questions: [
      {
        id: 'decade.1',
        text: {
          ru: 'Во что ты верил десять лет назад, а теперь не веришь?',
          en: 'What did you believe ten years ago that you no longer believe?',
        },
        hint: {
          ru: 'О людях, о деньгах, о себе, о том, как устроен мир.',
          en: 'About people, money, yourself, how the world works.',
        },
      },
      {
        id: 'decade.2',
        text: {
          ru: 'Что в тебе за эти десять лет совсем не изменилось? Ты этому рад?',
          en: 'What about you has not changed at all in these ten years? Are you glad of it?',
        },
      },
      {
        id: 'decade.3',
        text: {
          ru: 'Кто появился в твоей жизни за эти десять лет, а кто из неё ушёл? Кого из ушедших тебе не хватает?',
          en: 'Who came into your life over these ten years, and who left it? Whom among those who left do you miss?',
        },
      },
      {
        id: 'decade.4',
        text: {
          ru: 'Какое решение этих лет сильнее всего повернуло твою жизнь? Как близко ты был к тому, чтобы его не принять?',
          en: 'Which decision of these years turned your life the most? How close did you come to not making it?',
        },
      },
      {
        id: 'decade.5',
        text: {
          ru: 'Что ты хотел бы сказать себе через десять лет — тому, кто однажды это услышит?',
          en: 'What would you like to say to yourself ten years from now, to the one who will hear it someday?',
        },
        hint: {
          ru: 'Совет, просьба, вопрос — или просто привет.',
          en: 'Advice, a request, a question, or just hello.',
        },
      },
      {
        id: 'decade.6',
        text: {
          ru: 'Если бы у следующих десяти лет было название, каким бы ты хотел его видеть?',
          en: 'If the next ten years had a title, what would you want it to be?',
        },
      },
    ],
  },
  {
    id: 'speech',
    title: { ru: 'Что скажут о тебе', en: 'What they will say' },
    intro: {
      ru: 'В терапии принятия и ответственности (ACT) есть упражнение: представить праздник в честь своего восьмидесятилетия и тосты, которые там прозвучат. Это мягкий способ услышать, что для тебя важно, — чужими голосами.',
      en: 'Acceptance and commitment therapy (ACT) has an exercise: picture the party for your eightieth birthday and the toasts people make there. It is a gentle way to hear what matters to you, in other people\'s voices.',
    },
    questions: [
      {
        id: 'speech.1',
        text: {
          ru: 'Что ты хотел бы услышать в тосте старого друга на своё восьмидесятилетие? Какой случай он вспомнил бы?',
          en: 'What would you like to hear in an old friend\'s toast at your eightieth? Which story would they tell?',
        },
      },
      {
        id: 'speech.2',
        text: {
          ru: 'А теперь тост коллеги, с которым вы проработали много лет. За что ты хотел бы, чтобы он поднял бокал?',
          en: 'Now a toast from a colleague of many years. What would you want them to raise a glass to?',
        },
      },
      {
        id: 'speech.3',
        text: {
          ru: 'Что ты хотел бы услышать от человека, с которым прожил жизнь? Какие слова тронули бы тебя сильнее всего?',
          en: 'What would you like to hear from the person you spent your life with? Which words would move you most?',
        },
      },
      {
        id: 'speech.4',
        text: {
          ru: 'Что скажет о тебе ребёнок — твой или выросший рядом с тобой? Какую историю про тебя он расскажет?',
          en: 'What would a child say about you, your own or one who grew up near you? What story about you would they tell?',
        },
        hint: {
          ru: 'Это может быть племянник, крестник, сын друга.',
          en: 'It could be a nephew, a godchild, a friend\'s kid.',
        },
      },
      {
        id: 'speech.5',
        text: {
          ru: 'А если бы те же люди честно сказали тост сегодня — что прозвучало бы? Что тебя порадовало бы, а что задело?',
          en: 'And if these people spoke honestly today, what would they say? What would please you, and what would sting?',
        },
      },
      {
        id: 'speech.6',
        text: {
          ru: 'В чём тост, которого ты хочешь, сильнее всего расходится с тем, что сказали бы сегодня?',
          en: 'Where is the gap widest between the toast you want and the one you would get today?',
        },
        hint: {
          ru: 'Разрыв — не приговор, а указатель: туда тебе и хочется.',
          en: 'The gap is not a verdict but a signpost: that is where you want to go.',
        },
      },
    ],
  },
  {
    id: 'roles',
    title: { ru: 'Ты в разных ролях', en: 'You in different roles' },
    intro: {
      ru: 'В терапии принятия и ответственности (ACT) жизнь делят на области: дружба, работа, семья, пара, вера, место, где живёшь. В каждой можно спросить себя не «что я должен», а «каким я хочу здесь быть».',
      en: 'Acceptance and commitment therapy (ACT) divides life into areas: friendship, work, family, partnership, faith, the place you live. In each one you can ask not "what should I do" but "who do I want to be here".',
    },
    questions: [
      {
        id: 'roles.1',
        text: {
          ru: 'Каким другом ты хочешь быть? Что твои друзья могут знать о тебе наверняка?',
          en: 'What kind of friend do you want to be? What can your friends know about you for certain?',
        },
        hint: {
          ru: 'Где на этой неделе ты уже был таким другом, хотя бы в мелочи?',
          en: 'Where were you already that kind of friend this week, even in a small way?',
        },
      },
      {
        id: 'roles.2',
        text: {
          ru: 'Каким соседом ты хочешь быть — для людей за стеной, во дворе, в своём городе?',
          en: 'What kind of neighbour do you want to be, to the people next door, on your street, in your town?',
        },
        hint: {
          ru: 'Мелочи считаются: придержанная дверь, кивок, помощь с сумкой.',
          en: 'Small things count: a door held open, a nod, a hand with a bag.',
        },
      },
      {
        id: 'roles.3',
        text: {
          ru: 'Каким работником ты хочешь быть — неважно где и кем? Что люди должны чувствовать, получая твою работу?',
          en: 'What kind of worker do you want to be, whatever the job? What should people feel when they get your work?',
        },
        hint: {
          ru: 'Был ли на этой неделе час, когда ты работал именно так?',
          en: 'Was there an hour this week when you worked exactly that way?',
        },
      },
      {
        id: 'roles.4',
        text: {
          ru: 'Каким сыном ты хочешь быть — сейчас, когда ты сам взрослый?',
          en: 'What kind of son do you want to be, now that you are an adult yourself?',
        },
        hint: {
          ru: 'Где это проявилось в последний раз — в звонке, в заботе, в памяти?',
          en: 'When did it last show: in a call, in care, in memory?',
        },
      },
      {
        id: 'roles.5',
        text: {
          ru: 'Каким ты хочешь быть в своих отношениях? Что в тебе должно оставаться неизменным даже в плохой день?',
          en: 'Who do you want to be in your relationship? What in you should hold steady even on a bad day?',
        },
        hint: {
          ru: 'Вспомни один момент этой недели, где это было видно.',
          en: 'Recall one moment this week where it showed.',
        },
      },
      {
        id: 'roles.6',
        text: {
          ru: 'Каким верующим ты хочешь быть — или просто человеком, у которого есть что-то больше него самого?',
          en: 'What kind of believer, or simply a person with something larger in their life, do you want to be?',
        },
        hint: {
          ru: 'Что на этой неделе было знаком этого — пусть только для тебя?',
          en: 'What was a sign of it this week, even if only you noticed?',
        },
      },
    ],
  },
  {
    id: 'adult',
    title: { ru: 'Взрослость', en: 'Being a grown-up' },
    intro: {
      ru: 'Взрослым становишься не в восемнадцать и не за один день. У каждого есть своя картинка того, что значит быть взрослым мужчиной, — часть её взята у других, а часть так и не проверена.',
      en: 'You don\'t become an adult at eighteen or in a single day. Everyone carries a picture of what it means to be a grown man; part of it is borrowed from others, and part has never been tested.',
    },
    questions: [
      {
        id: 'adult.1',
        text: {
          ru: 'Что для тебя значит быть взрослым? Когда ты впервые почувствовал себя таким?',
          en: 'What does being an adult mean to you? When did you first feel like one?',
        },
      },
      {
        id: 'adult.2',
        text: {
          ru: 'Кто был для тебя примером настоящего взрослого? По чему это было видно?',
          en: 'Who was a real example of an adult for you? How could you tell?',
        },
        hint: {
          ru: 'Не обязательно родитель: тренер, сосед, начальник, старший друг.',
          en: 'Not necessarily a parent: a coach, a neighbour, a boss, an older friend.',
        },
      },
      {
        id: 'adult.3',
        text: {
          ru: 'Где ты до сих пор чувствуешь себя мальчишкой? Что в этом хорошего, а что мешает?',
          en: 'Where do you still feel like a kid? What is good about that, and what gets in the way?',
        },
      },
      {
        id: 'adult.4',
        text: {
          ru: 'Какую ответственность ты взял на себя сам, без напоминаний? А какую обходишь стороной?',
          en: 'What responsibility did you take on yourself, without being reminded? And which one do you steer around?',
        },
        hint: {
          ru: 'Без оценки — просто посмотри, где она лежит.',
          en: 'No judging; just look at where it lies.',
        },
      },
      {
        id: 'adult.5',
        text: {
          ru: 'Кто опирается на тебя? Каково это — когда на тебя рассчитывают?',
          en: 'Who leans on you? What is it like to be counted on?',
        },
      },
      {
        id: 'adult.6',
        text: {
          ru: 'Что из картинки «взрослого мужчины» тебе на самом деле не нужно? Чем можно не быть, оставаясь взрослым?',
          en: 'What in the picture of a "grown man" do you actually not need? What can you not be and still be an adult?',
        },
      },
    ],
  },
  {
    id: 'success',
    title: { ru: 'Успех', en: 'Success' },
    intro: {
      ru: 'Слово «успех» обычно достаётся нам готовым — из семьи, с работы, из ленты новостей. Стоит иногда проверить, совпадает ли оно с твоим собственным.',
      en: 'The word "success" usually comes to us ready-made, from family, from work, from the news feed. It is worth checking now and then whether it matches your own.',
    },
    questions: [
      {
        id: 'success.1',
        text: {
          ru: 'Когда ты в последний раз чувствовал себя успешным? Что тогда случилось?',
          en: 'When did you last feel successful? What happened then?',
        },
      },
      {
        id: 'success.2',
        text: {
          ru: 'Что такое успех для тебя — своими словами? А что считают успехом люди вокруг?',
          en: 'What is success to you, in your own words? And what do the people around you call success?',
        },
        hint: {
          ru: 'Заметь, где эти два ответа расходятся.',
          en: 'Notice where the two answers part ways.',
        },
      },
      {
        id: 'success.3',
        text: {
          ru: 'Какой твой успех со стороны совсем не похож на успех? Почему для тебя он считается?',
          en: 'Which of your successes doesn\'t look like success at all from the outside? Why does it count for you?',
        },
      },
      {
        id: 'success.4',
        text: {
          ru: 'Чьему успеху ты завидуешь? Что эта зависть говорит о том, чего хочешь ты сам?',
          en: 'Whose success do you envy? What does that envy say about what you yourself want?',
        },
        hint: {
          ru: 'Зависть — грубый, но честный указатель.',
          en: 'Envy is a crude but honest pointer.',
        },
      },
      {
        id: 'success.5',
        text: {
          ru: 'Чем ты платишь за успех — или платил бы? Где цена кажется тебе слишком высокой?',
          en: 'What do you pay for success, or would you? Where does the price seem too high?',
        },
      },
      {
        id: 'success.6',
        text: {
          ru: 'Какого успеха ты немного боишься? Что изменится, если он случится?',
          en: 'What success are you a little afraid of? What would change if it happened?',
        },
      },
    ],
  },
  {
    id: 'making',
    title: { ru: 'Делать своё', en: 'Making things' },
    intro: {
      ru: 'Сделать что-то самому — проект, полку, программу, ужин — особое чувство: раньше этого не было, а теперь оно есть. Эти вопросы — про тебя как про того, кто делает.',
      en: 'Making something yourself, whether a project, a shelf, a program or a dinner, is a special feeling: it wasn\'t there before, and now it is. These questions are about you as someone who makes things.',
    },
    questions: [
      {
        id: 'making.1',
        text: {
          ru: 'Что ты в последний раз сделал сам, от начала до конца, — руками, в коде, дома? Каково было закончить?',
          en: 'What did you last make yourself, start to finish, with your hands, in code, at home? How did finishing feel?',
        },
      },
      {
        id: 'making.2',
        text: {
          ru: 'Чем из сделанного тобой ты гордишься — неважно, большое оно или маленькое?',
          en: 'What that you made are you proud of, big or small?',
        },
        hint: {
          ru: 'Код, полка, ужин, ремонт, подарок — всё считается.',
          en: 'Code, a shelf, a dinner, a repair, a gift: it all counts.',
        },
      },
      {
        id: 'making.3',
        text: {
          ru: 'Что тебе приятнее делать — для других или для себя? Чем отличается чувство, когда готово?',
          en: 'Do you prefer making things for others or for yourself? How does the feeling differ when it\'s done?',
        },
      },
      {
        id: 'making.4',
        text: {
          ru: 'Вспомни, как ты что-то делал и очнулся через три часа. Что происходило у тебя в голове всё это время?',
          en: 'Remember making something and coming to three hours later. What was going on in your head all that time?',
        },
      },
      {
        id: 'making.5',
        text: {
          ru: 'Что ты хотел бы сделать, но стесняешься — вдруг выйдет криво или смешно?',
          en: 'What would you like to make but feel shy about, in case it comes out crooked or silly?',
        },
        hint: {
          ru: 'Представь, что никто не увидит результат — ни для похвалы, ни для критики.',
          en: 'Imagine no one sees the result, neither to praise nor to criticise it.',
        },
      },
      {
        id: 'making.6',
        text: {
          ru: 'Какое незаконченное дело до сих пор тебя зовёт? Что в нём осталось живым?',
          en: 'Which unfinished thing still calls to you? What in it is still alive?',
        },
        hint: {
          ru: 'Доделывать не обязательно — просто посмотри, почему оно не отпускает.',
          en: 'You don\'t have to finish it; just look at why it won\'t let go.',
        },
      },
    ],
  },
  {
    id: 'decide',
    title: { ru: 'Решения', en: 'Decisions' },
    intro: {
      ru: 'День состоит из маленьких выборов, а иногда в нём появляется большой. То, как ты решаешь, говорит о тебе не меньше, чем то, что ты решаешь.',
      en: 'A day is made of small choices, and now and then a big one turns up. How you decide says as much about you as what you decide.',
    },
    questions: [
      {
        id: 'decide.1',
        text: {
          ru: 'Как ты обычно решаешь: долго взвешиваешь, советуешься или тянешь до последнего момента?',
          en: 'How do you usually decide: weigh it for a long time, ask around, or wait until the last moment?',
        },
        hint: {
          ru: 'Вспомни последнее решение, на которое ушло больше дня.',
          en: 'Think of the last decision that took you more than a day.',
        },
      },
      {
        id: 'decide.2',
        text: {
          ru: 'Когда ты слушаешь чутьё, а когда считаешь плюсы и минусы? Что из этого реже тебя подводило?',
          en: 'When do you go with your gut, and when do you list pros and cons? Which one has let you down less often?',
        },
      },
      {
        id: 'decide.3',
        text: {
          ru: 'Кого ты спрашиваешь, когда решение трудное? Чего ты на самом деле ждёшь от этого разговора?',
          en: 'Whom do you ask when a decision is hard? What do you really want from that conversation?',
        },
        hint: {
          ru: 'Совета, разрешения, поддержки — или чтобы кто-то решил за тебя?',
          en: 'Advice, permission, support, or for someone to decide for you?',
        },
      },
      {
        id: 'decide.4',
        text: {
          ru: 'Каким решением ты гордишься — даже не результатом, а тем, как ты его принял?',
          en: 'Which decision are you proud of, less for how it turned out than for how you made it?',
        },
      },
      {
        id: 'decide.5',
        text: {
          ru: 'Какое решение ты откладываешь дольше всего? Что ты выигрываешь, пока оно не принято?',
          en: 'Which decision have you been putting off the longest? What do you gain while it stays unmade?',
        },
        hint: {
          ru: 'Откладывание тоже что-то даёт — покой, надежду, время.',
          en: 'Putting off gives you something too: calm, hope, time.',
        },
      },
      {
        id: 'decide.6',
        text: {
          ru: 'Когда решение ощущается по-настоящему твоим? Чем оно отличается от того, что принято, лишь бы от тебя отстали?',
          en: 'When does a decision feel truly yours? How is it different from one made just so people leave you alone?',
        },
      },
    ],
  },
  {
    id: 'unknown',
    title: { ru: 'Неизвестность', en: 'Not knowing' },
    intro: {
      ru: 'Хочется знать заранее: получится ли, хватит ли, как всё повернётся. Но большая часть жизни проходит, пока ответа ещё нет. Эти вопросы — про то, как ты живёшь в этом «пока».',
      en: 'You want to know in advance: will it work, will there be enough, how will it all turn out. But most of life happens before the answer arrives. These questions are about how you live in that "not yet".',
    },
    questions: [
      {
        id: 'unknown.1',
        text: {
          ru: 'Вспомни, когда ты не знал, чем всё кончится, а кончилось нормально. Что тогда помогло дождаться?',
          en: 'Remember a time you didn\'t know how things would end, and they ended fine. What helped you wait it out?',
        },
      },
      {
        id: 'unknown.2',
        text: {
          ru: 'Какая неизвестность даётся тебе сейчас тяжелее всего?',
          en: 'Which uncertainty is hardest for you right now?',
        },
        hint: {
          ru: 'Здоровье, деньги, работа, отношения — или будущее вообще?',
          en: 'Health, money, work, relationships, or the future in general?',
        },
      },
      {
        id: 'unknown.3',
        text: {
          ru: 'Что ты делаешь, чтобы почувствовать, что всё под контролем? Это правда помогает?',
          en: 'What do you do to feel that things are under control? Does it really help?',
        },
        hint: {
          ru: 'Списки, проверки, планы, новости, расчёты — что у тебя?',
          en: 'Lists, checking, plans, news, calculations: what is yours?',
        },
      },
      {
        id: 'unknown.4',
        text: {
          ru: 'Что на самом деле в твоих руках сегодня, если честно отделить это от всего остального?',
          en: 'What is actually in your hands today, if you honestly separate it from everything else?',
        },
      },
      {
        id: 'unknown.5',
        text: {
          ru: 'Что изменилось бы в твоих днях, если бы тебе не нужно было знать всё заранее?',
          en: 'What would change in your days if you didn\'t need to know everything in advance?',
        },
      },
      {
        id: 'unknown.6',
        text: {
          ru: 'Представь, что ты точно знаешь, как сложится твоя жизнь. Что из неё при этом пропало бы?',
          en: 'Imagine you knew exactly how your life would turn out. What would go missing from it?',
        },
      },
    ],
  },
  // --- part d ---
  {
    id: 'rest',
    title: { ru: 'Отдых', en: 'Rest' },
    intro: {
      ru: 'Усталость умеет притворяться ленью, а отдых — листанием ленты. Отдых, после которого правда есть силы, у каждого свой, и его стоит знать в лицо. Эти вопросы — про то, что восстанавливает именно тебя.',
      en: 'Tiredness can pass for laziness, and scrolling can pass for rest. The kind of rest that actually gives you energy back is different for everyone, and it is worth knowing yours by sight. These questions are about what restores you in particular.',
    },
    questions: [
      {
        id: 'rest.1',
        text: {
          ru: 'Когда ты в последний раз просыпался по-настоящему отдохнувшим? Что было накануне?',
          en: 'When did you last wake up truly rested? What happened the day before?',
        },
      },
      {
        id: 'rest.2',
        text: {
          ru: 'Что должно быть в выходном, чтобы в понедельник у тебя были силы? А чего в нём быть не должно?',
          en: 'What does a day off need to have for you to have energy on Monday? And what shouldn\'t be in it?',
        },
      },
      {
        id: 'rest.3',
        text: {
          ru: 'Что тебя по-настоящему восстанавливает, а что только выключает на время?',
          en: 'What truly restores you, and what only switches you off for a while?',
        },
        hint: {
          ru: 'После одного остаются силы, после другого — пустота. Сравни.',
          en: 'One leaves you with energy, the other with emptiness. Compare.',
        },
      },
      {
        id: 'rest.4',
        text: {
          ru: 'По каким мелочам ты замечаешь, что устал, — ещё до того, как совсем выдохся?',
          en: 'What small signs tell you that you\'re tired, before you\'re completely spent?',
        },
        hint: {
          ru: 'Раздражение, тяга к сладкому, бесконечная лента, плохой сон?',
          en: 'Irritability, craving sweets, endless scrolling, poor sleep?',
        },
      },
      {
        id: 'rest.5',
        text: {
          ru: 'Когда ты отдыхаешь, какой голос внутри говорит «пора бы делом заняться»? Чей он?',
          en: 'When you rest, what voice inside says "you should be doing something useful"? Whose voice is it?',
        },
      },
      {
        id: 'rest.6',
        text: {
          ru: 'Представь, что отдых входит в работу, как заправка — в дорогу. Что бы ты тогда перестал себе запрещать?',
          en: 'Imagine rest is part of work the way refuelling is part of a journey. What would you stop forbidding yourself then?',
        },
      },
    ],
  },
  {
    id: 'attention',
    title: { ru: 'Внимание', en: 'Attention' },
    intro: {
      ru: 'Внимание — то, из чего на самом деле сделан день: на что смотришь, тем и живёшь. Философ Симона Вейль называла внимание самой редкой и чистой формой щедрости. Эти вопросы — про то, куда твоё внимание уходит и кому достаётся.',
      en: 'Attention is what a day is actually made of: whatever you look at is what you live. The philosopher Simone Weil called attention the rarest and purest form of generosity. These questions are about where your attention goes and who gets it.',
    },
    questions: [
      {
        id: 'attention.1',
        text: {
          ru: 'Что сегодня первым забрало твоё внимание, когда ты проснулся?',
          en: 'What was the first thing that took your attention when you woke up today?',
        },
      },
      {
        id: 'attention.2',
        text: {
          ru: 'Вспомни, когда ты в последний раз взял телефон, ничего в нём не ища. Что ты чувствовал за секунду до этого?',
          en: 'Think of the last time you picked up your phone without looking for anything. What were you feeling a second before?',
        },
        hint: {
          ru: 'Скука, тревога, усталость, неловкость?',
          en: 'Boredom, anxiety, tiredness, awkwardness?',
        },
      },
      {
        id: 'attention.3',
        text: {
          ru: 'Какие паузы дня — очередь, лифт, ожидание — ты всегда заполняешь экраном? Что было бы в них, если оставить их пустыми?',
          en: 'Which pauses in your day — a queue, a lift, waiting — do you always fill with a screen? What would be in them if you left them empty?',
        },
      },
      {
        id: 'attention.4',
        text: {
          ru: 'Когда телефон тебе правда помогает — так, что потом ты рад, что взял его в руки?',
          en: 'When does your phone genuinely help you — so that afterwards you\'re glad you picked it up?',
        },
      },
      {
        id: 'attention.5',
        text: {
          ru: 'Когда ты в последний раз слушал человека целиком — без телефона и без мыслей о своём? Каким был тот разговор?',
          en: 'When did you last listen to someone fully — no phone, no thinking about your own stuff? What was that conversation like?',
        },
      },
      {
        id: 'attention.6',
        text: {
          ru: 'Чьё внимание к тебе ты помнишь до сих пор? Как ты понял, что тебя по-настоящему слушают?',
          en: 'Whose attention to you do you still remember? How did you know you were really being listened to?',
        },
        hint: {
          ru: 'Взгляд, вопрос, то, что запомнили твои слова.',
          en: 'A look, a question, the fact that they remembered what you said.',
        },
      },
    ],
  },
  {
    id: 'desire',
    title: { ru: 'Желания', en: 'Wants' },
    intro: {
      ru: 'Хотеть и получать удовольствие — разные вещи: нейробиолог Кент Берридж показал, что за них отвечают разные системы мозга. Поэтому можно сильно тянуться к тому, что почти не радует, и забывать о том, что радует по-настоящему. Эти вопросы — про то, чтобы отличать одно от другого.',
      en: 'Wanting something and enjoying it are different things: the neuroscientist Kent Berridge showed that different brain systems handle them. That is why you can crave what barely pleases you and forget what truly does. These questions are about telling the two apart.',
    },
    questions: [
      {
        id: 'desire.1',
        text: {
          ru: 'Чего этим утром хочется телу, а чего — душе? Совпадает ли это?',
          en: 'What does your body want this morning, and what does your soul want? Do they match?',
        },
      },
      {
        id: 'desire.2',
        text: {
          ru: 'Что ты раз за разом хочешь — сладкое, ленту, покупку, — а получив, почти не чувствуешь удовольствия?',
          en: 'What do you want again and again — sweets, the feed, a purchase — yet feel almost no pleasure once you have it?',
        },
        hint: {
          ru: 'Тянет сильно, а радует слабо — это и есть тот самый зуд.',
          en: 'A strong pull with weak pleasure — that\'s the itch.',
        },
      },
      {
        id: 'desire.3',
        text: {
          ru: 'Что тебе по-настоящему нравится, хотя тянет к этому редко?',
          en: 'What do you truly enjoy, even though you rarely feel drawn to it?',
        },
        hint: {
          ru: 'Часто это то, во что нужно пару минут входить.',
          en: 'Often it\'s something that takes a few minutes to get into.',
        },
      },
      {
        id: 'desire.4',
        text: {
          ru: 'Какое тихое желание ты давно отодвигаешь, потому что оно кажется несерьёзным?',
          en: 'What quiet wish have you been putting aside for a long time because it seems frivolous?',
        },
      },
      {
        id: 'desire.5',
        text: {
          ru: 'Возьми самое громкое желание этих дней. Что ты надеешься почувствовать, когда оно сбудется?',
          en: 'Take the loudest want of these days. What do you hope to feel when it comes true?',
        },
        hint: {
          ru: 'Спокойствие, гордость, свободу, тепло?',
          en: 'Calm, pride, freedom, warmth?',
        },
      },
      {
        id: 'desire.6',
        text: {
          ru: 'Какое желание когда-то было очень сильным, а потом тихо ушло? Что пришло на его место?',
          en: 'What desire was once very strong and then quietly faded? What took its place?',
        },
      },
    ],
  },
  {
    id: 'learn',
    title: { ru: 'Учиться новому', en: 'Learning new things' },
    intro: {
      ru: 'Взрослые часто решают про себя, что учиться — это для детей, а им уже поздно. Мозг с этим не согласен: он меняется всю жизнь. Эти вопросы — про то, как учишься именно ты.',
      en: 'Adults often decide that learning is for children and that it is too late for them. The brain disagrees: it keeps changing throughout life. These questions are about how you, in particular, learn.',
    },
    questions: [
      {
        id: 'learn.1',
        text: {
          ru: 'Что ты научился делать за последний год, чего раньше не умел? Мелочи тоже считаются.',
          en: 'What have you learned to do in the past year that you couldn\'t do before? Small things count too.',
        },
      },
      {
        id: 'learn.2',
        text: {
          ru: 'Как ты лучше всего учишься: читаешь, смотришь, как делают другие, пробуешь сам или объясняешь кому-то?',
          en: 'How do you learn best: reading, watching others, trying it yourself, or explaining it to someone?',
        },
      },
      {
        id: 'learn.3',
        text: {
          ru: 'В чём тебе хотелось бы однажды стать мастером — просто для себя?',
          en: 'What would you love to master one day — just for yourself?',
        },
      },
      {
        id: 'learn.4',
        text: {
          ru: 'Какой учитель — в школе, на работе, где угодно — что-то в тебе изменил? Что он делал иначе, чем другие?',
          en: 'Which teacher — at school, at work, anywhere — changed something in you? What did they do differently from the others?',
        },
      },
      {
        id: 'learn.5',
        text: {
          ru: 'Каково тебе быть новичком — медленным, неуклюжим, хуже других? Что ты чувствуешь в такие минуты?',
          en: 'What is it like for you to be a beginner — slow, clumsy, worse than others? What do you feel in those moments?',
        },
        hint: {
          ru: 'Неуклюжесть — обычная плата за вход в любое умение.',
          en: 'Clumsiness is the usual entry fee for any skill.',
        },
      },
      {
        id: 'learn.6',
        text: {
          ru: 'Если в тебе живёт мысль «новое мне даётся трудно», откуда она взялась? Всегда ли она права?',
          en: 'If you carry the thought "new things are hard for me", where did it come from? Is it always right?',
        },
        hint: {
          ru: 'Вспомни, что ты всё-таки освоил, хотя сначала было трудно.',
          en: 'Recall something you did master even though it was hard at first.',
        },
      },
    ],
  },
  {
    id: 'abroad',
    title: { ru: 'Жизнь в другой стране', en: 'Life in another country' },
    intro: {
      ru: 'Переезд в другую страну делит жизнь на «до» и «после», и обе половины остаются с тобой. Иногда стоит оглянуться: что ты увёз с собой, что нашёл на новом месте и кем стал по дороге.',
      en: 'Moving to another country splits life into a before and an after, and both halves stay with you. Sometimes it is worth looking back: what you brought with you, what you found in the new place, and who you became along the way.',
    },
    questions: [
      {
        id: 'abroad.1',
        text: {
          ru: 'По какой мелочи из прежней жизни ты скучаешь — звуку, запаху, вкусу, привычке?',
          en: 'What small thing from your old life do you miss — a sound, a smell, a taste, a habit?',
        },
      },
      {
        id: 'abroad.2',
        text: {
          ru: 'Что даёт тебе жизнь здесь, чего не было бы там?',
          en: 'What does life here give you that you wouldn\'t have had there?',
        },
      },
      {
        id: 'abroad.3',
        text: {
          ru: 'Что тебе дала страна, где ты вырос, — что ты увёз с собой, даже не заметив?',
          en: 'What did the country you grew up in give you — what did you bring with you without even noticing?',
        },
      },
      {
        id: 'abroad.4',
        text: {
          ru: 'Какой ты на другом языке? Что в тебе там звучит громче, а что остаётся за кадром?',
          en: 'Who are you in another language? What in you sounds louder there, and what stays off-screen?',
        },
        hint: {
          ru: 'Так же ли ты шутишь, споришь, ругаешься?',
          en: 'Do you joke, argue and swear the same way?',
        },
      },
      {
        id: 'abroad.5',
        text: {
          ru: 'В какие моменты здесь ты чувствуешь себя своим — а в какие чужим?',
          en: 'In which moments here do you feel you belong — and in which do you feel like an outsider?',
        },
        hint: {
          ru: 'Своим можно быть в стране, в районе, в деле или среди нескольких людей.',
          en: 'You can belong to a country, a neighbourhood, a craft or a handful of people.',
        },
      },
      {
        id: 'abroad.6',
        text: {
          ru: 'Что бы ты сказал себе в тот день, когда только приехал?',
          en: 'What would you tell yourself on the day you first arrived?',
        },
      },
    ],
  },
  {
    id: 'confidence',
    title: { ru: 'Уверенность', en: 'Confidence' },
    intro: {
      ru: 'Уверенность часто кажется чертой характера: либо есть, либо нет. Но у большинства людей она живёт в одних местах и пропадает в других. Эти вопросы — про то, где она есть у тебя и откуда берётся.',
      en: 'Confidence often seems like a trait: you either have it or you don\'t. But for most people it lives in some places and vanishes in others. These questions are about where yours is, and where it comes from.',
    },
    questions: [
      {
        id: 'confidence.1',
        text: {
          ru: 'В каких делах ты уверен в себе так, что даже не задумываешься об этом?',
          en: 'In what things are you so confident that you don\'t even think about it?',
        },
      },
      {
        id: 'confidence.2',
        text: {
          ru: 'Откуда берётся твоя уверенность, когда она есть: из опыта, из подготовки, из людей рядом?',
          en: 'Where does your confidence come from when you have it: experience, preparation, the people around you?',
        },
      },
      {
        id: 'confidence.3',
        text: {
          ru: 'Где уверенность пропадает у тебя быстрее всего? Что происходит за секунду до этого?',
          en: 'Where does your confidence vanish fastest? What happens a second before?',
        },
        hint: {
          ru: 'Мысль, взгляд, чей-то тон, ощущение в теле.',
          en: 'A thought, a look, someone\'s tone, a sensation in the body.',
        },
      },
      {
        id: 'confidence.4',
        text: {
          ru: 'Вспомни уверенного человека, которым ты восхищаешься. Что именно он делает — как говорит, стоит, молчит?',
          en: 'Think of a confident person you admire. What exactly do they do — how do they speak, stand, stay silent?',
        },
      },
      {
        id: 'confidence.5',
        text: {
          ru: 'Бывает, что ты изображаешь уверенность? Чем это ощущение отличается от настоящей?',
          en: 'Do you ever act confident? How does that feel different from the real thing?',
        },
        hint: {
          ru: 'Иногда одно незаметно переходит в другое.',
          en: 'Sometimes one quietly turns into the other.',
        },
      },
      {
        id: 'confidence.6',
        text: {
          ru: 'В каком недавнем разговоре тебе не хватило капли уверенности? Что бы ты сказал, будь её чуть больше?',
          en: 'In what recent conversation were you a drop of confidence short? What would you have said with a little more?',
        },
      },
    ],
  },
  {
    id: 'selfimage',
    title: { ru: 'Как ты себя видишь', en: 'How you see yourself' },
    intro: {
      ru: 'Перед зеркалом мы обычно что-то проверяем: всё ли в порядке, не слишком ли заметно. А ещё у тебя есть голос, жесты, манера говорить — по ним тебя узнают издалека. Эти вопросы — просто спокойно посмотреть на себя, ничего не исправляя.',
      en: 'In front of a mirror we are usually checking something: is everything fine, is it too noticeable. You also have a voice, gestures, a way of speaking — the things people recognise you by from afar. These questions are just a calm look at yourself, with nothing to fix.',
    },
    questions: [
      {
        id: 'selfimage.1',
        text: {
          ru: 'Что тебе нравится в своей внешности — глаза, руки, улыбка, что угодно?',
          en: 'What do you like about your appearance — your eyes, hands, smile, anything?',
        },
      },
      {
        id: 'selfimage.2',
        text: {
          ru: 'По чему тебя узнают, даже не видя, — по голосу, смеху, словечкам? Что из этого тебе в себе дорого?',
          en: 'What do people recognise you by without seeing you — your voice, your laugh, your pet phrases? Which of these do you treasure in yourself?',
        },
      },
      {
        id: 'selfimage.3',
        text: {
          ru: 'Что кто-то однажды сказал о твоей внешности или голосе — и это застряло надолго?',
          en: 'What did someone once say about your looks or your voice that stuck with you for a long time?',
        },
        hint: { ru: 'Хорошее тоже считается.', en: 'Good things count too.' },
      },
      {
        id: 'selfimage.4',
        text: {
          ru: 'Как тебя видит человек, который тебя любит? Что он замечает в тебе, чего не замечаешь ты?',
          en: 'How does someone who loves you see you? What do they notice in you that you don\'t?',
        },
      },
      {
        id: 'selfimage.5',
        text: {
          ru: 'Что в своей внешности ты стараешься прятать? От чьего взгляда?',
          en: 'What about your appearance do you try to hide? From whose eyes?',
        },
        hint: { ru: 'Менять ничего не нужно. Просто заметь.', en: 'Nothing needs to change. Just notice.' },
      },
      {
        id: 'selfimage.6',
        text: {
          ru: 'Как бы ты описал себя незнакомцу — так же тепло, как описал бы друга?',
          en: 'How would you describe yourself to a stranger — as warmly as you would describe a friend?',
        },
      },
    ],
  },
  {
    id: 'world',
    title: { ru: 'Мир вокруг', en: 'The world around you' },
    intro: {
      ru: 'На прогулке легко уйти в голову и пройти километры, ничего не увидев. Эти вопросы — повод поднять глаза. Отвечать можно прямо на ходу.',
      en: 'On a walk it is easy to sink into your head and cover kilometres without seeing anything. These questions are a reason to look up. You can answer them as you go.',
    },
    questions: [
      {
        id: 'world.1',
        text: {
          ru: 'Что сегодня на прогулке не так, как вчера?',
          en: 'What is different on today\'s walk compared with yesterday?',
        },
        hint: { ru: 'Свет, воздух, звуки, люди, лужи.', en: 'Light, air, sounds, people, puddles.' },
      },
      {
        id: 'world.2',
        text: {
          ru: 'Какое время года ты любишь больше всего? Что в нём есть такого, чего нет в остальных?',
          en: 'Which season do you love most? What does it have that the others don\'t?',
        },
      },
      {
        id: 'world.3',
        text: {
          ru: 'Посмотри на небо. Какое оно сегодня — и когда ты в последний раз разглядывал его просто так?',
          en: 'Look at the sky. What is it like today — and when did you last look at it just for the sake of it?',
        },
      },
      {
        id: 'world.4',
        text: {
          ru: 'Есть ли место на природе, которое ощущается твоим? Каким ты там становишься?',
          en: 'Is there a place in nature that feels like yours? Who do you become there?',
        },
      },
      {
        id: 'world.5',
        text: {
          ru: 'Какое место в твоём городе ты показал бы другу, который приехал всего на день? Почему именно его?',
          en: 'Which place in your city would you show a friend visiting for just one day? Why that one?',
        },
      },
      {
        id: 'world.6',
        text: {
          ru: 'Какое дерево, птица или чья-то собака попадаются тебе почти каждый день? Как они поживают в эту пору?',
          en: 'What tree, bird or someone\'s dog do you come across almost every day? How are they doing this time of year?',
        },
      },
    ],
  },
  {
    id: 'feelings',
    title: { ru: 'Чувства', en: 'Feelings' },
    intro: {
      ru: 'Чувства — это сигналы: что важно, что задело, чего не хватает. Многих из нас ещё в детстве научили слушать одни и пропускать мимо другие. Эти вопросы — про то, какие сигналы ты слышишь, а какие пока нет.',
      en: 'Feelings are signals: about what matters, what hurt, what is missing. Many of us learned early on to listen to some of them and let others pass. These questions are about which signals you hear and which you don\'t yet.',
    },
    questions: [
      {
        id: 'feelings.1',
        text: {
          ru: 'Какое чувство вчера было самым сильным? В какой момент оно пришло?',
          en: 'What was your strongest feeling yesterday? At what moment did it come?',
        },
      },
      {
        id: 'feelings.2',
        text: {
          ru: 'Где в теле ты первым замечаешь тревогу? А радость?',
          en: 'Where in your body do you first notice anxiety? And joy?',
        },
        hint: { ru: 'Плечи, живот, челюсть, дыхание.', en: 'Shoulders, stomach, jaw, breathing.' },
      },
      {
        id: 'feelings.3',
        text: {
          ru: 'Какие чувства ты себе легко разрешаешь, а какие сразу гасишь?',
          en: 'Which feelings do you easily allow yourself, and which do you put out straight away?',
        },
        hint: { ru: 'Грусть, зависть, нежность, страх, обида.', en: 'Sadness, envy, tenderness, fear, hurt.' },
      },
      {
        id: 'feelings.4',
        text: {
          ru: 'Какое чувство тебе труднее всего назвать — даже про себя?',
          en: 'Which feeling is hardest for you to name — even to yourself?',
        },
        hint: {
          ru: 'Иногда под «нормально» прячется что-то, у чего есть имя.',
          en: 'Sometimes "fine" hides something that has a name.',
        },
      },
      {
        id: 'feelings.5',
        text: {
          ru: 'Когда ты в последний раз плакал или был близко к этому? Что тебя тогда тронуло?',
          en: 'When did you last cry, or come close to it? What moved you then?',
        },
      },
      {
        id: 'feelings.6',
        text: {
          ru: 'Что в твоей семье делали, когда кто-то плакал или злился?',
          en: 'What did your family do when someone cried or got angry?',
        },
        hint: {
          ru: 'Утешали, стыдили, не замечали, отправляли в комнату?',
          en: 'Comforted them, shamed them, ignored it, sent them to their room?',
        },
      },
    ],
  },
];
