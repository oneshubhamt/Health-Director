/**
 * Every word the app shows, in Hindi (BUILD §1, rule 7). Everyday spoken Hindi, the words a person
 * would say aloud (PLAN §6). Typed as `WordList`, so a key missing from here, or one that English does
 * not have, is a compile error.
 */

import type { WordList } from './words.ts';

export const hi: WordList = {
  'app.name': 'SwasthOS',

  'language.hi': 'हिंदी',
  'language.en': 'English',

  'firstRun.who': 'यह किसके लिए है?',
  'firstRun.back': 'पीछे',
  'firstRun.saving': 'तैयार हो रहा है',
  'firstRun.failed': 'इस डिवाइस पर सहेजा नहीं जा सका। फिर से कोशिश करें।',
  'profile.defaultName': 'मैं',

  'presentation.gym': 'जिम',
  'presentation.gym.line': 'सेट जल्दी लिखें और अपनी तरक्की देखें।',
  'presentation.everything': 'सब कुछ',
  'presentation.everything.line': 'खाना, कसरत और पोषण, पूरे ब्योरे के साथ।',
  'presentation.simple': 'सरल',
  'presentation.simple.line': 'बहुत बड़े अक्षर, और हर काम एक टैप में।',

  'place.tabs': 'स्क्रीन',
  'place.today': 'आज',
  'place.food': 'खाना',
  'place.training': 'कसरत',
  'place.lifts': 'लिफ़्ट',
  'place.body': 'शरीर',
  'place.more': 'और',
  'place.food.line': 'आपके खाने के समय, आपकी पसंद और खानों की सूची यहाँ होगी।',
  'place.training.line': 'आपकी लिफ़्ट और उनके चार्ट यहाँ होंगे।',
  'place.body.line': 'आपके नाप यहाँ होंगे।',
  'place.more.settings': 'सेटिंग्स',

  'section.slots': 'आपका दिन',
  'section.slots.line': 'आपके दिन के समय यहाँ होंगे, अभी वाला सबसे पहले।',
  'section.workout': 'वर्कआउट',
  'section.workout.line': 'आपका वर्कआउट यहाँ होगा: सेट लिखें, पिछला दोहराएँ, या टाइप करें।',
  'section.muscle-map': 'मांसपेशियाँ',
  'section.muscle-map.line': 'इस हफ़्ते जिन मांसपेशियों की कसरत हुई, वे यहाँ दिखेंगी।',
  'section.week-plan': 'इस हफ़्ते',
  'section.week-plan.line': 'हफ़्ते की योजना, मांसपेशियों के हिसाब से, यहाँ होगी।',
  'section.nutrients': 'पोषण',
  'section.nutrients.line': 'आज का और इस हफ़्ते का पोषण यहाँ होगा।',

  'simple.today': 'आज',
  'simple.day-strip': 'मेरा दिन',
  'simple.day-strip.line': 'जल्दी आएगा',
  'simple.day-cards': 'अभी',
  'simple.day-cards.line': 'जल्दी आएगा',
  'simple.family': 'परिवार के लिए',

  'settings.title': 'सेटिंग्स',
  'settings.back': 'वापस',
  'settings.language': 'भाषा',
  'settings.theme': 'हल्का या गहरा',
  'theme.auto': 'डिवाइस जैसा',
  'theme.light': 'हल्का',
  'theme.dark': 'गहरा',
  'settings.size': 'अक्षरों का आकार',
  'settings.smaller': 'छोटा करें',
  'settings.larger': 'बड़ा करें',
  'settings.sizeNow': (percent: string) => `अभी सामान्य आकार का ${percent}।`,
  'settings.who': 'किसके लिए',
  'settings.who.line': 'इससे स्क्रीन, आज का पन्ना और अक्षरों का आकार बदलता है।',
  'settings.readOnly': 'इस व्यक्ति का डेटा SwasthOS के नए संस्करण ने सहेजा है। सेटिंग्स बदलने के लिए ऐप अपडेट करें।',

  'undo.button': 'वापस लें',
  'undo.lang': 'भाषा बदल गई।',
  'undo.theme': 'हल्का या गहरा बदल गया।',
  'undo.scale': 'अक्षरों का आकार बदल गया।',
  'undo.presentation': 'स्क्रीन बदल गईं।',
  'undo.failed': 'वापस नहीं हुआ: इस बीच बदल गया था।',
  'save.failed': 'सहेजा नहीं गया। फिर से कोशिश करें।',

  'start.choose': 'SwasthOS कौन इस्तेमाल कर रहा है?',
  'start.cleared': 'ब्राउज़र ने यहाँ सहेजा डेटा हटा दिया',
  'start.cleared.line':
    'इस डिवाइस पर जो लिखा था, वह चला गया, और उसकी कोई कॉपी अभी नहीं है। परिवार की लिखी योजनाएँ ऐप के साथ वापस आ जाती हैं।',
  'start.again': 'फिर से शुरू करें',
  'start.stopped': 'SwasthOS अपना डेटा नहीं खोल पा रहा',
  'start.stopped.damaged': 'सहेजा डेटा खराब है। कुछ नहीं बदला गया।',
  'start.stopped.old-layout': 'सहेजा डेटा ऐसे ढंग से रखा है जो यह संस्करण नहीं पढ़ सकता। कुछ नहीं बदला गया।',
  'start.stopped.blocked': 'SwasthOS का कोई दूसरा टैब डेटा पकड़े हुए है। उसे बंद करें, फिर कोशिश करें।',
  'start.stopped.unavailable': 'यह ब्राउज़र SwasthOS को यहाँ कुछ सहेजने नहीं देता, जैसे प्राइवेट विंडो में।',
  'start.stopped.missing': 'सहेजा डेटा यहाँ नहीं है।',
  'start.error': 'SwasthOS शुरू होते समय कुछ गड़बड़ हो गई।',
  'start.retry': 'फिर से कोशिश करें',
  'start.held': 'ये सेटिंग्स SwasthOS के नए संस्करण ने सहेजी हैं। इन्हें खोलने के लिए ऐप अपडेट करें।',
  'start.incomplete': 'इनमें से कुछ सेटिंग्स नहीं मिलीं, इसलिए SwasthOS इन्हें नहीं दिखा सकता।',

  'notice.read-only': 'यह डेटा SwasthOS के नए संस्करण ने सहेजा है। बदलाव करने के लिए ऐप अपडेट करें।',
  'notice.device-read-only': 'इस डिवाइस की लोगों की सूची SwasthOS के नए संस्करण ने सहेजी है। ऐप अपडेट करें।',
  'notice.behind': 'इस डिवाइस पर पिछली बार सहेजे से पुराना डेटा है: हो सकता है ब्राउज़र ने पुरानी कॉपी लौटा दी हो।',
  'notice.persistence': 'जगह कम होने पर ब्राउज़र SwasthOS का डेटा हटा सकता है।',
  'notice.close': 'बंद करें',

  'unsupported.title': 'यह ब्राउज़र SwasthOS नहीं चला सकता',
  'unsupported.missing': (names: string) => `इसमें ${names} नहीं है।`,
  'unsupported.update': 'ब्राउज़र अपडेट करें, या SwasthOS किसी दूसरे ब्राउज़र में खोलें।',
};
