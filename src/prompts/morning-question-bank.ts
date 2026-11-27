import type { MorningTheme } from './morning-questions.js';

/**
 * The first 24 themes, written for this bot. Method-based and further themes live in
 * morning-question-bank-more.ts; the order the bot walks them in is set in morning-questions.ts.
 * Ids are stable — the rotation state in the database refers to them.
 */
export const CORE_THEMES: MorningTheme[] = [
  {
    id: 'now',
    title: { ru: 'Здесь и сейчас', en: 'Here and now' },
    intro: {
      ru: 'Мысли легко уходят в завтра: там больше денег, меньше неизвестного, всё наконец сложилось. А жизнь при этом идёт сегодня. Эти вопросы — про то, что уже есть.',
      en: 'The mind slips easily into tomorrow, where there is more money, less uncertainty and everything has finally worked out. Life, meanwhile, is happening today. These questions are about what is already here.',
    },
    questions: [
      {
        id: 'now.1',
        text: {
          ru: 'Что хорошего вокруг тебя прямо сейчас, чего ты бы не заметил, если бы не остановился?',
          en: 'What is good around you right now that you would miss if you didn\'t stop?',
        },
        hint: {
          ru: 'Три вещи: что видишь, что слышишь, что чувствует тело.',
          en: 'Three things: what you see, what you hear, what your body feels.',
        },
      },
      {
        id: 'now.2',
        text: {
          ru: 'Когда ты в последний раз был полностью в моменте — не думал ни о прошлом, ни о будущем? Что тогда происходило?',
          en: 'When were you last fully in the moment, thinking of neither past nor future? What was happening?',
        },
        hint: {
          ru: 'Ищи не «счастливый» момент, а тот, где ты просто был.',
          en: 'Look for a moment where you simply were, not necessarily a happy one.',
        },
      },
      {
        id: 'now.3',
        text: {
          ru: 'Какой момент сегодняшнего дня ты можешь прожить медленнее, чем обычно?',
          en: 'Which moment of today could you live more slowly than usual?',
        },
        hint: { ru: 'Завтрак, дорога, разговор, душ — что угодно.', en: 'Breakfast, the commute, a conversation, a shower — anything.' },
      },
      {
        id: 'now.4',
        text: {
          ru: 'Что ты откладываешь «на потом, когда всё наладится», хотя мог бы сделать уже сейчас?',
          en: 'What are you putting off "until things settle down" that you could already do now?',
        },
        hint: { ru: 'Не обязательно дело: удовольствие, разговор, отдых.', en: 'Not necessarily a task: a pleasure, a conversation, rest.' },
      },
      {
        id: 'now.5',
        text: {
          ru: 'Если бы этот обычный день был последним таким днём в твоей жизни, что бы ты в нём заметил?',
          en: 'If this ordinary day were the last day like it in your life, what would you notice in it?',
        },
      },
      {
        id: 'now.6',
        text: {
          ru: 'О чём ты думаешь, когда ни о чём не думаешь? Куда по умолчанию уходит твоя голова?',
          en: 'What do you think about when you think about nothing? Where does your mind go by default?',
        },
        hint: { ru: 'Будущее, прошлое, работа, другие люди?', en: 'The future, the past, work, other people?' },
      },
    ],
  },
  {
    id: 'enough',
    title: { ru: 'Достаточно', en: 'Enough' },
    intro: {
      ru: 'Когда есть квартира, хочется дом; когда есть дом — что-то ещё. Планка уезжает вместе с тобой. Эти вопросы — про то, где для тебя «хватит».',
      en: 'Once there is a flat, you want a house; once there is a house, something else. The bar moves with you. These questions are about where "enough" is for you.',
    },
    questions: [
      {
        id: 'enough.1',
        text: {
          ru: 'Как бы ты понял, что тебе уже достаточно? Что должно быть в жизни, чтобы ты перестал гнаться?',
          en: 'How would you know you already have enough? What would have to be in your life for you to stop chasing?',
        },
        hint: { ru: 'Попробуй назвать не сумму, а ощущение.', en: 'Try naming a feeling rather than a number.' },
      },
      {
        id: 'enough.2',
        text: {
          ru: 'Чего ты очень хотел пять лет назад и что теперь у тебя есть? Как долго это радовало?',
          en: 'What did you badly want five years ago that you have now? How long did it make you glad?',
        },
      },
      {
        id: 'enough.3',
        text: {
          ru: 'Чего ты хочешь потому, что это нужно тебе, а чего — чтобы было не хуже, чем у других?',
          en: 'What do you want because you need it, and what so as not to fall behind others?',
        },
      },
      {
        id: 'enough.4',
        text: {
          ru: 'Если бы больше ничего нельзя было купить или добиться, что в твоей жизни уже стоило бы беречь?',
          en: 'If nothing more could be bought or achieved, what in your life would already be worth looking after?',
        },
      },
      {
        id: 'enough.5',
        text: {
          ru: 'Где в погоне за большим ты теряешь то, что есть сейчас?',
          en: 'Where, chasing more, do you lose what you have now?',
        },
      },
      {
        id: 'enough.6',
        text: {
          ru: 'Кого ты знаешь, кому, похоже, достаточно? Что в нём такого?',
          en: 'Who do you know who seems to have enough? What is it about them?',
        },
      },
    ],
  },
  {
    id: 'time',
    title: { ru: 'Время', en: 'Time' },
    intro: {
      ru: 'Время — единственное, что нельзя накопить и вернуть. Стоит иногда посмотреть, куда оно на самом деле уходит.',
      en: 'Time is the one thing you can neither save up nor get back. It is worth looking now and then at where it actually goes.',
    },
    questions: [
      {
        id: 'time.1',
        text: {
          ru: 'Если бы кто-то посмотрел запись твоей последней недели, что он решил бы — что для тебя важнее всего?',
          en: 'If someone watched a recording of your last week, what would they conclude matters most to you?',
        },
        hint: { ru: 'Судят по часам, а не по словам.', en: 'Judged by hours, not by words.' },
      },
      {
        id: 'time.2',
        text: {
          ru: 'На что ты тратишь время, о чём потом жалеешь, — и что это время тебе на самом деле даёт?',
          en: 'What do you spend time on and regret afterwards — and what does that time actually give you?',
        },
        hint: { ru: 'У каждой привычки есть выгода. Какая у этой?', en: 'Every habit pays off somehow. How does this one?' },
      },
      {
        id: 'time.3',
        text: {
          ru: 'Какой час в неделе тебе самый дорогой? Что в нём происходит?',
          en: 'Which hour of the week is most precious to you? What happens in it?',
        },
      },
      {
        id: 'time.4',
        text: {
          ru: 'Что бы ты делал с лишним свободным часом в день, если бы его нельзя было потратить на экран?',
          en: 'What would you do with one extra free hour a day if it couldn\'t be spent on a screen?',
        },
      },
      {
        id: 'time.5',
        text: {
          ru: 'Какое время в жизни ты вспоминаешь как «тогда я жил по-настоящему»? Чем оно отличалось от сейчас?',
          en: 'Which time in your life do you remember as "back then I was really living"? How was it different from now?',
        },
      },
      {
        id: 'time.6',
        text: {
          ru: 'Что ты делаешь, «чтобы убить время»? Почему его хочется убить?',
          en: 'What do you do "to kill time"? Why does it want killing?',
        },
      },
    ],
  },
  {
    id: 'body',
    title: { ru: 'Тело', en: 'The body' },
    intro: {
      ru: 'Тело несёт тебя каждый день и редко получает внимание, пока не заболит. Эти вопросы — про твои отношения с ним.',
      en: 'Your body carries you every day and rarely gets attention until it hurts. These questions are about your relationship with it.',
    },
    questions: [
      {
        id: 'body.1',
        text: {
          ru: 'Как ты сейчас обращаешься со своим телом: как с другом, с инструментом или с проблемой?',
          en: 'How do you treat your body these days: as a friend, a tool, or a problem?',
        },
      },
      {
        id: 'body.2',
        text: {
          ru: 'Когда ты в последний раз чувствовал себя в теле хорошо — сильным, лёгким, живым? Что тогда было?',
          en: 'When did you last feel good in your body — strong, light, alive? What was going on?',
        },
      },
      {
        id: 'body.3',
        text: {
          ru: 'Что тело пытается сказать тебе в последнее время, а ты не слушаешь?',
          en: 'What has your body been trying to tell you lately that you aren\'t listening to?',
        },
      },
      {
        id: 'body.4',
        text: {
          ru: 'Что бы ты делал для здоровья, если бы это была не обязанность, а забота о человеке, которого любишь?',
          en: 'What would you do for your health if it were not a duty but care for someone you love?',
        },
      },
      {
        id: 'body.5',
        text: {
          ru: 'Какое одно маленькое удовольствие для тела ты мог бы себе позволить на этой неделе?',
          en: 'What one small pleasure for your body could you allow yourself this week?',
        },
        hint: { ru: 'Вода, сауна, растяжка, сон, солнце.', en: 'Water, a sauna, a stretch, sleep, the sun.' },
      },
      {
        id: 'body.6',
        text: {
          ru: 'Что мешает тебе заботиться о здоровье так, как ты сам считаешь правильным?',
          en: 'What stops you from looking after your health the way you yourself think is right?',
        },
        hint: { ru: 'Назови честно и без оценки — просто назови.', en: 'Name it honestly and without judgement — just name it.' },
      },
    ],
  },
  {
    id: 'fear',
    title: { ru: 'Страх', en: 'Fear' },
    intro: {
      ru: 'Многое из того, чего мы не делаем, держится не на лени, а на страхе, который не всегда узнаёшь в лицо.',
      en: 'Much of what we don\'t do rests not on laziness but on a fear we don\'t always recognise.',
    },
    questions: [
      {
        id: 'fear.1',
        text: {
          ru: 'Чего ты избегаешь — и что, по-твоему, случится, если ты это сделаешь?',
          en: 'What do you avoid — and what do you think would happen if you did it?',
        },
        hint: { ru: 'Доведи мысль до конца: «и тогда…, и тогда…».', en: 'Follow the thought to its end: "and then…, and then…".' },
      },
      {
        id: 'fear.2',
        text: {
          ru: 'Какой страх был у тебя десять лет назад, которого теперь нет? Что его убрало?',
          en: 'What fear did you have ten years ago that is gone now? What made it go?',
        },
      },
      {
        id: 'fear.3',
        text: {
          ru: 'Что бы ты сделал в этом году, если бы точно знал, что тебя никто не осудит?',
          en: 'What would you do this year if you knew for certain nobody would judge you?',
        },
      },
      {
        id: 'fear.4',
        text: {
          ru: 'Где страх когда-то тебя защитил, а теперь только мешает?',
          en: 'Where did fear once protect you, and now only gets in the way?',
        },
      },
      {
        id: 'fear.5',
        text: {
          ru: 'Каким был бы самый маленький шаг навстречу тому, чего ты боишься?',
          en: 'What would the smallest possible step towards what you fear look like?',
        },
        hint: { ru: 'Не делать — просто представить, какой он.', en: 'Not to take it — just to picture it.' },
      },
      {
        id: 'fear.6',
        text: {
          ru: 'Чего ты боишься больше: попробовать и не справиться или не попробовать никогда?',
          en: 'Which scares you more: trying and failing, or never trying?',
        },
      },
    ],
  },
  {
    id: 'closeness',
    title: { ru: 'Близость', en: 'Closeness' },
    intro: {
      ru: 'Близкий человек видит тебя чаще всех — и именно с ним проще всего перестать замечать друг друга.',
      en: 'The person closest to you sees you more than anyone — and with them it is easiest to stop noticing each other.',
    },
    questions: [
      {
        id: 'closeness.1',
        text: {
          ru: 'Когда вы с близким человеком в последний раз были по-настоящему вместе — не рядом, а вместе?',
          en: 'When were you and your partner last truly together — not just side by side, but together?',
        },
      },
      {
        id: 'closeness.2',
        text: {
          ru: 'Что тебе нужно от близкого человека, но ты об этом не просишь? Почему?',
          en: 'What do you need from your partner but don\'t ask for? Why not?',
        },
      },
      {
        id: 'closeness.3',
        text: {
          ru: 'Что ты ценишь в нём, но давно не говорил вслух?',
          en: 'What do you value in them that you haven\'t said out loud in a long time?',
        },
      },
      {
        id: 'closeness.4',
        text: {
          ru: 'Как ты обычно показываешь любовь — и как её лучше всего чувствует другой?',
          en: 'How do you usually show love — and how does the other person best feel it?',
        },
      },
      {
        id: 'closeness.5',
        text: {
          ru: 'Что повторяется в ваших ссорах? Какая твоя часть в этом повторе?',
          en: 'What keeps repeating in your arguments? What is your part in that repetition?',
        },
      },
      {
        id: 'closeness.6',
        text: {
          ru: 'Что вы любили делать вдвоём, а потом перестали?',
          en: 'What did the two of you love doing together and then stop?',
        },
      },
    ],
  },
  {
    id: 'people',
    title: { ru: 'Люди', en: 'People' },
    intro: {
      ru: 'Кому-то хорошо одному, кому-то нужна толпа. Где-то между — твоя мера людей. Эти вопросы — про неё.',
      en: 'Some people are fine alone, some need a crowd. Somewhere in between is your measure of people. These questions are about it.',
    },
    questions: [
      {
        id: 'people.1',
        text: {
          ru: 'С кем тебе легко? Что эти люди делают такого, что с ними легко?',
          en: 'Who are you at ease with? What do those people do that makes it easy?',
        },
      },
      {
        id: 'people.2',
        text: {
          ru: 'Какой человек дал тебе в жизни больше всего — и знает ли он об этом?',
          en: 'Who has given you the most in life — and do they know it?',
        },
      },
      {
        id: 'people.3',
        text: {
          ru: 'Чего тебе не хватает в общении: глубины, количества, общего дела, смеха?',
          en: 'What is missing in your social life: depth, quantity, a shared project, laughter?',
        },
      },
      {
        id: 'people.4',
        text: {
          ru: 'Кого ты давно не видел и был бы рад увидеть? Что мешает написать?',
          en: 'Who haven\'t you seen in a long time and would be glad to see? What stops you writing to them?',
        },
      },
      {
        id: 'people.5',
        text: {
          ru: 'Каким тебя видят люди, которые знают тебя недолго? А каким ты на самом деле?',
          en: 'How do people who have known you only a short while see you? And what are you really like?',
        },
      },
      {
        id: 'people.6',
        text: {
          ru: 'Что ты мог бы дать людям вокруг такого, что умеешь только ты?',
          en: 'What could you give the people around you that only you know how to give?',
        },
      },
    ],
  },
  {
    id: 'roots',
    title: { ru: 'Откуда ты', en: 'Where you come from' },
    intro: {
      ru: 'Многое в нас — из семьи, где мы выросли: что считалось нормальным, о чём молчали, за что хвалили.',
      en: 'Much of us comes from the family we grew up in: what counted as normal, what went unsaid, what earned praise.',
    },
    questions: [
      {
        id: 'roots.1',
        text: {
          ru: 'Что твоя семья считала главным в жизни? Согласен ли ты с этим сейчас?',
          en: 'What did your family consider most important in life? Do you agree with it now?',
        },
      },
      {
        id: 'roots.2',
        text: {
          ru: 'Что ты взял от отца и что от матери из того, что хочешь сохранить?',
          en: 'What did you take from your father and from your mother that you want to keep?',
        },
      },
      {
        id: 'roots.3',
        text: {
          ru: 'Что из своего детства ты точно не хочешь повторять?',
          en: 'What from your childhood do you definitely not want to repeat?',
        },
      },
      {
        id: 'roots.4',
        text: {
          ru: 'За что тебя хвалили в детстве? Как это влияет на тебя сейчас?',
          en: 'What were you praised for as a child? How does that affect you now?',
        },
      },
      {
        id: 'roots.5',
        text: {
          ru: 'О чём в твоей семье не говорили вслух?',
          en: 'What was never said out loud in your family?',
        },
      },
      {
        id: 'roots.6',
        text: {
          ru: 'Что ты хотел бы сказать родителям, пока есть возможность?',
          en: 'What would you like to tell your parents while you still can?',
        },
      },
    ],
  },
  {
    id: 'childhood',
    title: { ru: 'Детство', en: 'Childhood' },
    intro: {
      ru: 'Ребёнок, которым ты был, никуда не делся. Он до сих пор что-то любит, чего-то боится и иногда подаёт голос.',
      en: 'The child you were hasn\'t gone anywhere. It still loves some things, fears others, and sometimes speaks up.',
    },
    questions: [
      {
        id: 'childhood.1',
        text: {
          ru: 'Что ты любил делать в детстве так, что забывал про время?',
          en: 'What did you love doing as a child so much that you forgot about time?',
        },
      },
      {
        id: 'childhood.2',
        text: {
          ru: 'Каким ты был в десять лет? Что бы тот ребёнок подумал о тебе сейчас?',
          en: 'What were you like at ten? What would that child think of you now?',
        },
      },
      {
        id: 'childhood.3',
        text: {
          ru: 'Какое воспоминание из детства греет до сих пор?',
          en: 'Which childhood memory still warms you?',
        },
      },
      {
        id: 'childhood.4',
        text: {
          ru: 'Чего тебе не хватало в детстве, что ты до сих пор ищешь?',
          en: 'What did you lack as a child that you are still looking for?',
        },
      },
      {
        id: 'childhood.5',
        text: {
          ru: 'Какая детская мечта так и осталась мечтой? Она всё ещё твоя?',
          en: 'Which childhood dream stayed a dream? Is it still yours?',
        },
      },
      {
        id: 'childhood.6',
        text: {
          ru: 'Что тебе говорили о тебе в детстве, во что ты до сих пор веришь?',
          en: 'What were you told about yourself as a child that you still believe?',
        },
        hint: { ru: 'Это правда — или просто чьи-то слова?', en: 'Is it true — or just somebody\'s words?' },
      },
    ],
  },
  {
    id: 'work',
    title: { ru: 'Работа', en: 'Work' },
    intro: {
      ru: 'Работа забирает лучшую часть дня. Стоит иногда спросить, что ты получаешь взамен, кроме денег.',
      en: 'Work takes the best part of the day. It is worth asking now and then what you get back besides money.',
    },
    questions: [
      {
        id: 'work.1',
        text: {
          ru: 'Что тебе по-настоящему нравится в работе, если убрать деньги и признание?',
          en: 'What do you genuinely like about your work once money and recognition are taken away?',
        },
      },
      {
        id: 'work.2',
        text: {
          ru: 'Когда ты в последний раз гордился своей работой? Кто об этом знал?',
          en: 'When were you last proud of your work? Who knew about it?',
        },
      },
      {
        id: 'work.3',
        text: {
          ru: 'Насколько твоё настроение зависит от того, что скажут на работе? Хочешь ли ты, чтобы так было?',
          en: 'How much does your mood depend on what people at work say? Do you want it to?',
        },
      },
      {
        id: 'work.4',
        text: {
          ru: 'Какой была бы работа, которую ты делал бы и бесплатно?',
          en: 'What would work you\'d do for free look like?',
        },
      },
      {
        id: 'work.5',
        text: {
          ru: 'Чему ты хочешь научиться в работе за следующий год?',
          en: 'What do you want to learn at work over the next year?',
        },
      },
      {
        id: 'work.6',
        text: {
          ru: 'Где граница, после которой работа начинает забирать больше, чем даёт?',
          en: 'Where is the line beyond which work starts taking more than it gives?',
        },
      },
    ],
  },
  {
    id: 'money',
    title: { ru: 'Деньги', en: 'Money' },
    intro: {
      ru: 'Деньги — всегда немного больше, чем деньги: это безопасность, свобода, оценка себя, страх.',
      en: 'Money is always a little more than money: safety, freedom, self-worth, fear.',
    },
    questions: [
      {
        id: 'money.1',
        text: {
          ru: 'Что для тебя значат деньги — безопасность, свободу, уважение, что-то ещё?',
          en: 'What does money mean to you — safety, freedom, respect, something else?',
        },
      },
      {
        id: 'money.2',
        text: {
          ru: 'Какая сумма на счету дала бы тебе спокойствие? И что будет, когда она там появится?',
          en: 'What amount in the bank would give you peace of mind? And what will happen once it is there?',
        },
        hint: {
          ru: 'Вспомни, что было, когда ты дошёл до прошлой такой цифры.',
          en: 'Remember what happened when you reached the last such number.',
        },
      },
      {
        id: 'money.3',
        text: {
          ru: 'Какие траты делают тебя счастливее надолго, а какие — на минуту?',
          en: 'Which spending makes you happier for long, and which only for a minute?',
        },
      },
      {
        id: 'money.4',
        text: {
          ru: 'Что ты усвоил о деньгах в детстве — и как это управляет тобой сейчас?',
          en: 'What did you learn about money as a child — and how does it steer you now?',
        },
      },
      {
        id: 'money.5',
        text: {
          ru: 'Что бы ты делал иначе, если бы деньги перестали быть вопросом?',
          en: 'What would you do differently if money stopped being an issue?',
        },
      },
      {
        id: 'money.6',
        text: {
          ru: 'На чём ты экономишь, хотя экономить на этом не стоит?',
          en: 'What do you economise on that isn\'t worth economising on?',
        },
      },
    ],
  },
  {
    id: 'joy',
    title: { ru: 'Радость', en: 'Joy' },
    intro: {
      ru: 'Удовольствию не обязательно быть полезным. Эти вопросы — про радость без оправданий.',
      en: 'Pleasure doesn\'t have to be useful. These questions are about joy without excuses.',
    },
    questions: [
      {
        id: 'joy.1',
        text: {
          ru: 'Что тебя радует просто так — без пользы и без цели?',
          en: 'What makes you glad for no reason — with no use and no goal?',
        },
      },
      {
        id: 'joy.2',
        text: {
          ru: 'Когда ты в последний раз смеялся до слёз? С кем?',
          en: 'When did you last laugh until you cried? Who were you with?',
        },
      },
      {
        id: 'joy.3',
        text: {
          ru: 'Что ты разрешаешь себе только после того, как «заслужил»?',
          en: 'What do you allow yourself only once you have "earned" it?',
        },
      },
      {
        id: 'joy.4',
        text: {
          ru: 'Какое простое удовольствие незаметно ушло из твоей жизни?',
          en: 'Which simple pleasure has quietly slipped out of your life?',
        },
        hint: { ru: 'Книга, игра, кино, небо, прогулка без цели.', en: 'A book, a game, a film, the sky, a walk with no destination.' },
      },
      {
        id: 'joy.5',
        text: {
          ru: 'Что из того, что ты любишь, ты делаешь вполсилы, потому что параллельно думаешь о другом?',
          en: 'Which of the things you love do you do half-heartedly because you are thinking about something else?',
        },
      },
      {
        id: 'joy.6',
        text: {
          ru: 'Каким был бы твой идеальный ленивый день?',
          en: 'What would your ideal lazy day look like?',
        },
      },
    ],
  },
  {
    id: 'values',
    title: { ru: 'Ценности', en: 'Values' },
    intro: {
      ru: 'Цели заканчиваются, когда их достигаешь. Ценности — нет: это направление, а не точка.',
      en: 'Goals end when you reach them. Values don\'t: they are a direction, not a point.',
    },
    questions: [
      {
        id: 'values.1',
        text: {
          ru: 'Какие три слова ты хотел бы услышать о себе от людей, которые хорошо тебя знают?',
          en: 'Which three words would you like people who know you well to use about you?',
        },
      },
      {
        id: 'values.2',
        text: {
          ru: 'Где на этой неделе ты поступил по своим ценностям, хотя иначе было бы проще?',
          en: 'Where this week did you act on your values when it would have been easier not to?',
        },
      },
      {
        id: 'values.3',
        text: {
          ru: 'Что для тебя важно настолько, что ради этого ты пожертвовал бы удобством?',
          en: 'What matters to you enough that you would give up comfort for it?',
        },
      },
      {
        id: 'values.4',
        text: {
          ru: 'Какая из твоих ценностей сейчас получает меньше всего времени?',
          en: 'Which of your values gets the least time right now?',
        },
      },
      {
        id: 'values.5',
        text: {
          ru: 'Чем ты отличаешься от человека, которым стал бы, если бы просто плыл по течению?',
          en: 'How are you different from the person you\'d have become just drifting along?',
        },
      },
      {
        id: 'values.6',
        text: {
          ru: 'Чего ты не станешь делать ни за какие деньги?',
          en: 'What would you not do for any amount of money?',
        },
      },
    ],
  },
  {
    id: 'finite',
    title: { ru: 'Конечность', en: 'Finitude' },
    intro: {
      ru: 'Мысль о конце звучит мрачно, но ничто так не проясняет, что важно сейчас.',
      en: 'Thinking about the end sounds grim, yet nothing clarifies better what matters now.',
    },
    questions: [
      {
        id: 'finite.1',
        text: {
          ru: 'Если бы у тебя осталось пять лет, что бы ты перестал делать в первый же день?',
          en: 'If you had five years left, what would you stop doing on the very first day?',
        },
      },
      {
        id: 'finite.2',
        text: {
          ru: 'О чём ты пожалеешь, если всё останется как есть?',
          en: 'What will you regret if everything stays as it is?',
        },
      },
      {
        id: 'finite.3',
        text: {
          ru: 'Что ты хочешь оставить после себя — не в вещах, а в людях?',
          en: 'What do you want to leave behind — not in things, but in people?',
        },
      },
      {
        id: 'finite.4',
        text: {
          ru: 'Кому ты не сказал важного? Что это за слова?',
          en: 'Who haven\'t you told something important? What are the words?',
        },
      },
      {
        id: 'finite.5',
        text: {
          ru: 'Если бы ты в восемьдесят оглянулся на жизнь, за что был бы себе благодарен?',
          en: 'Looking back on your life at eighty, what would you be grateful to yourself for?',
        },
      },
      {
        id: 'finite.6',
        text: {
          ru: 'Что из того, что тебя сейчас тревожит, будет совсем неважно через десять лет?',
          en: 'Which of the things worrying you now won\'t matter at all in ten years?',
        },
      },
    ],
  },
  {
    id: 'faith',
    title: { ru: 'Вера и смысл', en: 'Faith and meaning' },
    intro: {
      ru: 'У каждого есть что-то больше себя: Бог, семья, дело, смысл. Эти вопросы — про твою связь с этим.',
      en: 'Everyone has something bigger than themselves: God, family, a calling, meaning. These questions are about your connection to it.',
    },
    questions: [
      {
        id: 'faith.1',
        text: {
          ru: 'Во что ты веришь, даже когда не можешь этого доказать?',
          en: 'What do you believe even when you can\'t prove it?',
        },
      },
      {
        id: 'faith.2',
        text: {
          ru: 'Когда ты чувствуешь себя ближе всего к Богу или к чему-то большему, чем ты?',
          en: 'When do you feel closest to God, or to something bigger than you?',
        },
      },
      {
        id: 'faith.3',
        text: {
          ru: 'Что даёт тебе силы в плохие дни?',
          en: 'What gives you strength on bad days?',
        },
      },
      {
        id: 'faith.4',
        text: {
          ru: 'Ради чего ты встаёшь утром — если честно?',
          en: 'What do you get up for in the morning — honestly?',
        },
      },
      {
        id: 'faith.5',
        text: {
          ru: 'Есть ли в твоей жизни благодарность, обращённая не к людям? Как она звучит?',
          en: 'Is there gratitude in your life that isn\'t addressed to people? What does it sound like?',
        },
      },
      {
        id: 'faith.6',
        text: {
          ru: 'Что мешает тебе быть ближе к тому, во что ты веришь?',
          en: 'What keeps you from being closer to what you believe in?',
        },
        hint: { ru: 'Убирать это не обязательно. Просто назови.', en: 'You don\'t have to remove it. Just name it.' },
      },
    ],
  },
  {
    id: 'self',
    title: { ru: 'Ты сам', en: 'Yourself' },
    intro: {
      ru: 'С собой ты говоришь чаще, чем с кем-либо ещё. То, как именно, во многом решает, как тебе живётся.',
      en: 'You talk to yourself more than to anyone else. How you do it shapes much of how life feels.',
    },
    questions: [
      {
        id: 'self.1',
        text: {
          ru: 'Как ты говоришь с собой, когда ошибаешься? Сказал бы ты так другу?',
          en: 'How do you talk to yourself when you make a mistake? Would you say that to a friend?',
        },
      },
      {
        id: 'self.2',
        text: {
          ru: 'Что ты в себе уважаешь — без «но»?',
          en: 'What do you respect in yourself — with no "but"?',
        },
      },
      {
        id: 'self.3',
        text: {
          ru: 'Какую историю о себе ты рассказываешь чаще всего? Правдива ли она до конца?',
          en: 'Which story about yourself do you tell most often? Is it entirely true?',
        },
      },
      {
        id: 'self.4',
        text: {
          ru: 'В чём ты вырос за последние три года, хотя сам этого почти не замечаешь?',
          en: 'How have you grown in the last three years without really noticing?',
        },
      },
      {
        id: 'self.5',
        text: {
          ru: 'Что в себе ты считаешь «таким уж родился»? А если это просто привычка?',
          en: 'What about yourself do you consider "just how I was born"? What if it is only a habit?',
        },
      },
      {
        id: 'self.6',
        text: {
          ru: 'Каким ты становишься, когда тебе хорошо? Что тогда в тебе проявляется?',
          en: 'Who do you become when you feel good? What shows up in you then?',
        },
      },
    ],
  },
  {
    id: 'anger',
    title: { ru: 'Обида и злость', en: 'Resentment and anger' },
    intro: {
      ru: 'Злость и обида — сигналы: задели что-то важное для тебя. Стоит понять, что именно.',
      en: 'Anger and resentment are signals that something important to you was touched. It is worth knowing what.',
    },
    questions: [
      {
        id: 'anger.1',
        text: {
          ru: 'На что ты злишься чаще всего? Какая нужда или ценность за этим стоит?',
          en: 'What do you get angry about most often? What need or value stands behind it?',
        },
      },
      {
        id: 'anger.2',
        text: {
          ru: 'Какую обиду ты носишь дольше всего? Чего она тебе стоит?',
          en: 'Which resentment have you carried longest? What does it cost you?',
        },
      },
      {
        id: 'anger.3',
        text: {
          ru: 'Что ты делаешь со злостью: выпускаешь, прячешь, превращаешь в шутку?',
          en: 'What do you do with anger: let it out, hide it, turn it into a joke?',
        },
      },
      {
        id: 'anger.4',
        text: {
          ru: 'Кому ты мог бы что-то простить — не ради него, а ради себя?',
          en: 'Whom could you forgive something — not for their sake, but for yours?',
        },
      },
      {
        id: 'anger.5',
        text: {
          ru: 'Когда твоя шутка в последний раз была щитом, а не шуткой?',
          en: 'When was your joke last a shield rather than a joke?',
        },
      },
      {
        id: 'anger.6',
        text: {
          ru: 'Если бы твоя злость могла говорить спокойно, о чём бы она попросила?',
          en: 'If your anger could speak calmly, what would it ask for?',
        },
      },
    ],
  },
  {
    id: 'change',
    title: { ru: 'Перемены', en: 'Change' },
    intro: {
      ru: 'Меняться трудно не от слабости: старое просто знакомее. Эти вопросы — про то, как перемены получаются у тебя на самом деле.',
      en: 'Change is hard not out of weakness: the old is simply more familiar. These questions are about how change actually works for you.',
    },
    questions: [
      {
        id: 'change.1',
        text: {
          ru: 'Какую привычку ты однажды поменял по-настоящему? Что тогда сработало?',
          en: 'Which habit did you once truly change? What worked that time?',
        },
      },
      {
        id: 'change.2',
        text: {
          ru: 'Что ты обещаешь себе снова и снова? А если это обещание вообще не твоё?',
          en: 'What do you promise yourself again and again? What if the promise isn\'t really yours?',
        },
      },
      {
        id: 'change.3',
        text: {
          ru: 'Какой перемены ты ждёшь, что она «придёт сама», когда появится желание?',
          en: 'Which change are you waiting to "come by itself" once the desire appears?',
        },
      },
      {
        id: 'change.4',
        text: {
          ru: 'Что помогает тебе держать слово: другой человек, дата, азарт, что-то ещё?',
          en: 'What helps you keep your word: another person, a date, excitement, something else?',
        },
      },
      {
        id: 'change.5',
        text: {
          ru: 'Что ты уже делаешь хорошо и мог бы делать чуть больше?',
          en: 'What do you already do well and could do a little more of?',
        },
      },
      {
        id: 'change.6',
        text: {
          ru: 'Что в своей жизни ты меньше всего хочешь менять?',
          en: 'What in your life do you least want to change?',
        },
      },
    ],
  },
  {
    id: 'gratitude',
    title: { ru: 'Благодарность', en: 'Gratitude' },
    intro: {
      ru: 'То, что есть, легко перестаёшь видеть. Благодарность — просто внимание к тому, что уже твоё.',
      en: 'It is easy to stop seeing what you have. Gratitude is simply attention to what is already yours.',
    },
    questions: [
      {
        id: 'gratitude.1',
        text: {
          ru: 'Что в сегодняшней жизни есть у тебя такого, о чём три года назад ты мечтал?',
          en: 'What do you have in your life today that you dreamed of three years ago?',
        },
      },
      {
        id: 'gratitude.2',
        text: {
          ru: 'Кто сделал для тебя что-то, что ты принял как должное?',
          en: 'Who did something for you that you took for granted?',
        },
      },
      {
        id: 'gratitude.3',
        text: {
          ru: 'Что хорошего случилось вчера, пусть даже мелочь?',
          en: 'What good thing happened yesterday, however small?',
        },
      },
      {
        id: 'gratitude.4',
        text: {
          ru: 'За что ты можешь поблагодарить себя самого?',
          en: 'What can you thank yourself for?',
        },
      },
      {
        id: 'gratitude.5',
        text: {
          ru: 'Что в твоём доме, теле, городе тебе нравится, но ты давно этого не замечал?',
          en: 'What do you like about your home, your body, your city that you haven\'t noticed in a while?',
        },
      },
      {
        id: 'gratitude.6',
        text: {
          ru: 'Кому ты мог бы сегодня сказать спасибо — по-настоящему, с подробностями?',
          en: 'Whom could you thank today — properly, with the details?',
        },
      },
    ],
  },
  {
    id: 'compass',
    title: { ru: 'Будущее как компас', en: 'The future as a compass' },
    intro: {
      ru: 'Будущее хорошо как направление и плохо как линейка для сегодняшнего дня. Эти вопросы — про то, куда ты идёшь и зачем.',
      en: 'The future works well as a direction and badly as a ruler for today. These questions are about where you are going and why.',
    },
    questions: [
      {
        id: 'compass.1',
        text: {
          ru: 'Каким человеком ты хочешь стать — не что иметь, а каким быть?',
          en: 'What kind of person do you want to become — not what to have, but who to be?',
        },
      },
      {
        id: 'compass.2',
        text: {
          ru: 'Что в твоей картинке будущего действительно твоё, а что взято из чужих жизней?',
          en: 'What in your picture of the future is really yours, and what is borrowed from other people\'s lives?',
        },
      },
      {
        id: 'compass.3',
        text: {
          ru: 'Какое качество того будущего ты можешь прожить уже сегодня — пусть на десять минут?',
          en: 'Which quality of that future could you live today — even for ten minutes?',
        },
      },
      {
        id: 'compass.4',
        text: {
          ru: 'Если будущее, которого ты хочешь, не наступит, что всё равно сделает жизнь хорошей?',
          en: 'If the future you want never comes, what would still make life good?',
        },
      },
      {
        id: 'compass.5',
        text: {
          ru: 'Что в твоих планах держится на страхе, а что — на желании?',
          en: 'Which of your plans rest on fear, and which on desire?',
        },
      },
      {
        id: 'compass.6',
        text: {
          ru: 'Какой шаг на этой неделе ведёт туда, куда ты хочешь, а не просто к следующей цели?',
          en: 'Which step this week leads where you want to go, rather than just to the next goal?',
        },
      },
    ],
  },
  {
    id: 'home',
    title: { ru: 'Дом', en: 'Home' },
    intro: {
      ru: 'Дом — это не только стены. Это место, где можно быть собой.',
      en: 'Home is more than walls. It is the place where you can be yourself.',
    },
    questions: [
      {
        id: 'home.1',
        text: {
          ru: 'Когда ты по-настоящему чувствовал себя дома? Где это было и с кем?',
          en: 'When did you truly feel at home? Where was it, and who was there?',
        },
      },
      {
        id: 'home.2',
        text: {
          ru: 'Что делает место твоим: вещи, люди, ритуалы, вид из окна?',
          en: 'What makes a place yours: things, people, rituals, the view from the window?',
        },
      },
      {
        id: 'home.3',
        text: {
          ru: 'Что тебе нравится в нынешнем доме, но ты привык и перестал это замечать?',
          en: 'What do you like about your current home that you have grown used to and stopped noticing?',
        },
      },
      {
        id: 'home.4',
        text: {
          ru: 'Каким должен быть дом, чтобы туда хотелось возвращаться? Что из этого зависит от стен?',
          en: 'What must a home be like for you to want to come back to it? How much of that depends on the walls?',
        },
      },
      {
        id: 'home.5',
        text: {
          ru: 'Что ты мог бы изменить дома за час, чтобы там стало лучше?',
          en: 'What could you change at home in an hour to make it better?',
        },
      },
      {
        id: 'home.6',
        text: {
          ru: 'Где ты чувствуешь себя дома внутри себя?',
          en: 'Where inside yourself do you feel at home?',
        },
      },
    ],
  },
  {
    id: 'parent',
    title: { ru: 'Родительство', en: 'Parenthood' },
    intro: {
      ru: 'Есть у тебя дети или только будут — у каждого есть представление о том, каким родителем он хочет быть.',
      en: 'Whether you have children or they are still to come, everyone has some picture of the parent they want to be.',
    },
    questions: [
      {
        id: 'parent.1',
        text: {
          ru: 'Каким родителем ты хочешь быть? Что ребёнок должен чувствовать рядом с тобой?',
          en: 'What kind of parent do you want to be? What should a child feel when they are with you?',
        },
      },
      {
        id: 'parent.2',
        text: {
          ru: 'Что из того, что было у тебя, ты хочешь передать детям — и что из того, чего у тебя не было?',
          en: 'What that you had do you want to pass on to your children — and what that you never had?',
        },
      },
      {
        id: 'parent.3',
        text: {
          ru: 'Какой твой самый честный страх о родительстве?',
          en: 'What is your most honest fear about parenthood?',
        },
      },
      {
        id: 'parent.4',
        text: {
          ru: 'Чему ребёнок мог бы научиться у тебя, просто глядя, как ты живёшь?',
          en: 'What could a child learn from you just by watching how you live?',
        },
      },
      {
        id: 'parent.5',
        text: {
          ru: 'Что тебе хотелось бы изменить в себе до того, как появятся дети, или вместе с ними?',
          en: 'What would you like to change in yourself before children arrive, or alongside them?',
        },
      },
      {
        id: 'parent.6',
        text: {
          ru: 'Каким ты хочешь, чтобы тебя вспоминали твои дети?',
          en: 'How do you want your children to remember you?',
        },
      },
    ],
  },
  {
    id: 'past',
    title: { ru: 'Прошлое', en: 'The past' },
    intro: {
      ru: 'Прошлое уже не изменить, но можно изменить то, как ты к нему относишься.',
      en: 'The past can\'t be changed, but how you relate to it can.',
    },
    questions: [
      {
        id: 'past.1',
        text: {
          ru: 'Какое решение из прошлого ты считаешь лучшим в своей жизни?',
          en: 'Which past decision do you consider the best of your life?',
        },
      },
      {
        id: 'past.2',
        text: {
          ru: 'За что ты до сих пор себя не простил? Что бы ты сказал себе тогдашнему?',
          en: 'What have you still not forgiven yourself for? What would you tell the you of back then?',
        },
      },
      {
        id: 'past.3',
        text: {
          ru: 'Какой трудный период научил тебя тому, чего иначе ты бы не узнал?',
          en: 'Which hard period taught you something you would not have learned otherwise?',
        },
      },
      {
        id: 'past.4',
        text: {
          ru: 'Чем ты тихо гордишься, хотя никому об этом не рассказываешь?',
          en: 'What are you quietly proud of without telling anyone?',
        },
      },
      {
        id: 'past.5',
        text: {
          ru: 'Кого из своего прошлого ты вспоминаешь с теплом?',
          en: 'Whom from your past do you remember warmly?',
        },
      },
      {
        id: 'past.6',
        text: {
          ru: 'Что бы ты посоветовал себе пятилетней давности? Послушался бы?',
          en: 'What advice would you give yourself five years ago? Would you have listened?',
        },
      },
    ],
  },
  {
    id: 'play',
    title: { ru: 'Любопытство и игра', en: 'Curiosity and play' },
    intro: {
      ru: 'Взрослые редко делают что-то просто из интереса. А любопытство — один из самых живых способов быть в моменте.',
      en: 'Adults rarely do things just out of interest. Yet curiosity is one of the liveliest ways to be in the moment.',
    },
    questions: [
      {
        id: 'play.1',
        text: {
          ru: 'Что тебе было бы интересно попробовать, если бы не нужно было сразу быть в этом хорошим?',
          en: 'What would you like to try if you didn\'t have to be good at it straight away?',
        },
      },
      {
        id: 'play.2',
        text: {
          ru: 'О чём ты можешь говорить часами?',
          en: 'What could you talk about for hours?',
        },
      },
      {
        id: 'play.3',
        text: {
          ru: 'Когда ты в последний раз узнал что-то, что тебя по-настоящему удивило?',
          en: 'When did you last learn something that genuinely surprised you?',
        },
      },
      {
        id: 'play.4',
        text: {
          ru: 'Что бы ты делал, будь у тебя свободный месяц без единого обязательства?',
          en: 'What would you do with a free month and not a single obligation?',
        },
      },
      {
        id: 'play.5',
        text: {
          ru: 'Какую игру — в любом смысле — ты любишь больше всего? Что тебя в ней цепляет?',
          en: 'Which game — in any sense — do you love most? What hooks you about it?',
        },
      },
      {
        id: 'play.6',
        text: {
          ru: 'Что вокруг тебя ты никогда толком не рассматривал, хотя видишь каждый день?',
          en: 'What around you have you never really looked at, though you see it every day?',
        },
      },
    ],
  },
];
