import type { LanguageCode } from '../types/mp';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  regionNote: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', regionNote: 'International' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', regionNote: 'Madhya Pradesh' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', regionNote: 'Maharashtra / Malwa' },
  { code: 'gu', label: 'Gujarati', nativeLabel: 'ગુજરાતી', regionNote: 'Gujarat Border' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', regionNote: 'East India' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', regionNote: 'South India' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', regionNote: 'Deccan' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', regionNote: 'Karnataka' },
];

export interface UIStrings {
  nav: {
    discover: string;
    planner: string;
    map: string;
    culture: string;
    myTrips: string;
    account: string;
    signIn: string;
  };
  hero: {
    kicker: string;
    headline: string;
    subheading: string;
    searchPlaceholder: string;
    ctaExplore: string;
    ctaPlan: string;
  };
  sections: {
    experiencesTitle: string;
    lovedTitle: string;
    recommendedTitle: string;
    hiddenGemsTitle: string;
    plannerTitle: string;
    mapTitle: string;
    cultureTitle: string;
    safetyTitle: string;
    myTripsTitle: string;
  };
  actions: {
    search: string;
    viewDetails: string;
    saveWishlist: string;
    saved: string;
    addToTrip: string;
    generateTrip: string;
    askMitra: string;
    emergencySos: string;
    bookExperience: string;
    filterAll: string;
  };
  fallbackNotice: string;
}

export const TRANSLATIONS: Record<LanguageCode, UIStrings> = {
  en: {
    nav: {
      discover: 'Explore',
      planner: 'Trip Planner',
      map: 'Map',
      culture: 'Culture',
      myTrips: 'My Trips',
      account: 'Account',
      signIn: 'Sign In',
    },
    hero: {
      kicker: 'Madhya Pradesh · Central India',
      headline: 'The Heart of Incredible India',
      subheading:
        'Discover the Soul of Incredible India — from UNESCO sandstone temples and Royal Bengal tiger reserves to sacred Narmada ghats and living crafts.',
      searchPlaceholder: 'Search Khajuraho, Kanha, Orchha, Ujjain, Mandu, or hidden gems...',
      ctaExplore: 'Explore Destinations',
      ctaPlan: 'Plan My Trip with AI',
    },
    sections: {
      experiencesTitle: 'Explore Madhya Pradesh by Experience',
      lovedTitle: 'Most Loved Destinations',
      recommendedTitle: 'Personalized For Your Journey',
      hiddenGemsTitle: 'Hidden Gems & Offbeat Trails',
      plannerTitle: 'MP Smart Trip Planner',
      mapTitle: 'Interactive Madhya Pradesh Atlas',
      cultureTitle: 'Festivals, Cuisine & Living Crafts',
      safetyTitle: 'Travel Safety & Emergency Suite',
      myTripsTitle: 'My Trips, Bookings & Traveler Passport',
    },
    actions: {
      search: 'Search',
      viewDetails: 'Explore Place',
      saveWishlist: 'Save',
      saved: 'Saved',
      addToTrip: 'Add to Trip',
      generateTrip: 'Generate AI Itinerary',
      askMitra: 'Ask MP Mitra',
      emergencySos: 'SOS Safety',
      bookExperience: 'Reserve',
      filterAll: 'All Places',
    },
    fallbackNotice: '',
  },
  hi: {
    nav: {
      discover: 'खोजें',
      planner: 'ट्रिप प्लानर',
      map: 'मानचित्र',
      culture: 'संस्कृति',
      myTrips: 'मेरी यात्राएं',
      account: 'खाता',
      signIn: 'लॉग इन',
    },
    hero: {
      kicker: 'मध्य प्रदेश · भारत का हृदय',
      headline: 'अतुल्य भारत का हृदय',
      subheading:
        'अतुल्य भारत की आत्मा का अनुभव करें — खजुराहो की विश्व धरोहर, कान्हा के बाघ अभयारण्य, नर्मदा के पावन घाट और जीवंत हस्तशिल्प।',
      searchPlaceholder: 'खजुराहो, कान्हा, ओरछा, उज्जैन, मांडू या ऑफबीट स्थान खोजें...',
      ctaExplore: 'पर्यटन स्थल देखें',
      ctaPlan: 'AI से यात्रा बनाएं',
    },
    sections: {
      experiencesTitle: 'अनुभव के अनुसार मध्य प्रदेश खोजें',
      lovedTitle: 'सर्वाधिक लोकप्रिय स्थल',
      recommendedTitle: 'आपकी पसंद के अनुसार सुझाव',
      hiddenGemsTitle: 'अनछुए और छुपे हुए रत्न',
      plannerTitle: 'एमपी स्मार्ट ट्रिप प्लानर',
      mapTitle: 'इंटरैक्टिव मध्य प्रदेश मानचित्र',
      cultureTitle: 'उत्सव, व्यंजन और हस्तशिल्प',
      safetyTitle: 'यात्रा सुरक्षा और आपातकालीन सहायता',
      myTripsTitle: 'मेरी यात्राएं, बुकिंग और ट्रैवलर पासपोर्ट',
    },
    actions: {
      search: 'खोजें',
      viewDetails: 'विवरण देखें',
      saveWishlist: 'सहेजें',
      saved: 'सहेजा गया',
      addToTrip: 'यात्रा में जोड़ें',
      generateTrip: 'AI यात्रा योजना बनाएं',
      askMitra: 'एमपी मित्र से पूछें',
      emergencySos: 'SOS सुरक्षा',
      bookExperience: 'बुक करें',
      filterAll: 'सभी स्थल',
    },
    fallbackNotice: 'कुछ विस्तृत ऐतिहासिक विवरण मूल अंग्रेजी स्रोत में दिखाए गए हैं।',
  },
  mr: {
    nav: {
      discover: 'शोध घ्या',
      planner: 'सहल नियोजक',
      map: 'नकाशा',
      culture: 'संस्कृती',
      myTrips: 'माझ्या सहली',
      account: 'खाते',
      signIn: 'साइन इन',
    },
    hero: {
      kicker: 'मध्य प्रदेश · अतुल्य भारताचे हृदय',
      headline: 'अतुल्य भारताचे हृदय',
      subheading:
        'युनेस्को वारसा मंदिरे, व्याघ्र प्रकल्प, पवित्र नर्मदा घाट आणि समृद्ध मालवा-निमाड संस्कृतीचा अनुभव घ्या.',
      searchPlaceholder: 'खजुराहो, कान्हा, ओरछा, उज्जैन किंवा मांडू शोधा...',
      ctaExplore: 'स्थळे पहा',
      ctaPlan: 'AI सहल तयार करा',
    },
    sections: {
      experiencesTitle: 'अनुभवानुसार मध्य प्रदेश',
      lovedTitle: 'लोकप्रिय पर्यटन स्थळे',
      recommendedTitle: 'तुमच्यासाठी खास शिफारसी',
      hiddenGemsTitle: 'अपरिचित आणि निसर्गरम्य स्थळे',
      plannerTitle: 'एमपी स्मार्ट ट्रिप प्लॅनर',
      mapTitle: 'मध्य प्रदेश संवादात्मक नकाशा',
      cultureTitle: 'सण, खाद्यसंस्कृती आणि हस्तकला',
      safetyTitle: 'प्रवास सुरक्षा व आपत्कालीन मदत',
      myTripsTitle: 'माझ्या सहली व पासपोर्ट',
    },
    actions: {
      search: 'शोधा',
      viewDetails: 'माहिती पहा',
      saveWishlist: 'जतन करा',
      saved: 'जतन केले',
      addToTrip: 'सहलीत जोडा',
      generateTrip: 'AI नियोजन तयार करा',
      askMitra: 'एमपी मित्र',
      emergencySos: 'SOS मदत',
      bookExperience: 'बुक करा',
      filterAll: 'सर्व स्थळे',
    },
    fallbackNotice: 'काही सविस्तर ऐतिहासिक माहिती इंग्रजी मूळ स्रोतात दाखवली आहे (मराठी इंटरफेस सक्रिय).',
  },
  gu: {
    nav: {
      discover: 'અન્વેષણ',
      planner: 'ટ્રિપ પ્લાનર',
      map: 'નકશો',
      culture: 'સંસ્કૃતિ',
      myTrips: 'મારી મુસાફરી',
      account: 'ખાતું',
      signIn: 'સાઇન ઇન',
    },
    hero: {
      kicker: 'મધ્ય પ્રદેશ · ભારતનું હૃદય',
      headline: 'અતુલ્ય ભારતનું હૃદય',
      subheading:
        'યુનેસ્કો હેરિટેજ મંદિરો, વાઘ અભયારણ્યો, પવિત્ર નર્મદા ઘાટ અને જીવંત હસ્તકલાનો અનુભવ કરો.',
      searchPlaceholder: 'ખજુરાહો, કાન્હા, ઓરછા, ઉજ્જૈન અથવા માંડુ શોધો...',
      ctaExplore: 'સ્થળો જુઓ',
      ctaPlan: 'AI સાથે પ્રવાસ બનાવો',
    },
    sections: {
      experiencesTitle: 'અનુભવ મુજબ મધ્ય પ્રદેશ',
      lovedTitle: 'સૌથી લોકપ્રિય સ્થળો',
      recommendedTitle: 'તમારી પસંદગી મુજબ સૂચનો',
      hiddenGemsTitle: 'અજાણ્યા અને અદ્ભુત સ્થળો',
      plannerTitle: 'એમપી સ્માર્ટ ટ્રિપ પ્લાનર',
      mapTitle: 'મધ્ય પ્રદેશ ઇન્ટરેક્ટિવ નકશો',
      cultureTitle: 'તહેવારો, ભોજન અને હસ્તકલા',
      safetyTitle: 'મુસાફરી સુરક્ષા અને કટોકટી',
      myTripsTitle: 'મારી મુસાફરી અને પાસપોર્ટ',
    },
    actions: {
      search: 'શોધો',
      viewDetails: 'વિગતો જુઓ',
      saveWishlist: 'સાચવો',
      saved: 'સાચવેલ',
      addToTrip: 'ટ્રિપમાં ઉમેરો',
      generateTrip: 'AI આયોજન બનાવો',
      askMitra: 'એમપી મિત્ર',
      emergencySos: 'SOS સુરક્ષા',
      bookExperience: 'બુક કરો',
      filterAll: 'બધા સ્થળો',
    },
    fallbackNotice: 'કેટલીક વિગતવાર માહિતી મૂળ અંગ્રેજી સ્ત્રોતમાં દર્શાવવામાં આવી છે.',
  },
  bn: {
    nav: {
      discover: 'অন্বেষণ',
      planner: 'ট্রিপ প্ল্যানার',
      map: 'মানচিত্র',
      culture: 'সংস্কৃতি',
      myTrips: 'আমার ভ্রমণ',
      account: 'অ্যাকাউন্ট',
      signIn: 'সাইন ইন',
    },
    hero: {
      kicker: 'মধ্যপ্রদেশ · ভারতের হৃদয়',
      headline: 'অতুল্য ভারতের হৃদয়',
      subheading:
        'ইউনেস্কো ঐতিহ্য, বাঘের অভয়ারণ্য, পবিত্র নর্মদা ঘাট এবং ঐতিহ্যবাহী কারুশিল্পের মধ্যপ্রদেশ আবিষ্কার করুন।',
      searchPlaceholder: 'খাজুরাহো, কানহা, ওরছা, উজ্জয়িনী বা মাণ্ডু খুঁজুন...',
      ctaExplore: 'গন্তব্য দেখুন',
      ctaPlan: 'AI দিয়ে ভ্রমণ সাজান',
    },
    sections: {
      experiencesTitle: 'অভিজ্ঞতা অনুযায়ী মধ্যপ্রদেশ',
      lovedTitle: 'সবচেয়ে জনপ্রিয় গন্তব্য',
      recommendedTitle: 'আপনার জন্য বাছাইকৃত',
      hiddenGemsTitle: 'লুকানো রত্ন ও অফবিট স্থান',
      plannerTitle: 'এমপি স্মার্ট ট্রিপ প্ল্যানার',
      mapTitle: 'মধ্যপ্রদেশ ইন্টারঅ্যাক্টিভ মানচিত্র',
      cultureTitle: 'উৎসব, খাবার ও হস্তশিল্প',
      safetyTitle: 'ভ্রমণ সুরক্ষা ও জরুরি সহায়তা',
      myTripsTitle: 'আমার ভ্রমণ ও ট্রাভেলার পাসপোর্ট',
    },
    actions: {
      search: 'খুঁজুন',
      viewDetails: 'বিস্তারিত',
      saveWishlist: 'সংরক্ষণ',
      saved: 'সংরক্ষিত',
      addToTrip: 'ভ্রমণে যোগ করুন',
      generateTrip: 'AI পরিকল্পনা তৈরি করুন',
      askMitra: 'এমপি মিত্র',
      emergencySos: 'SOS সুরক্ষা',
      bookExperience: 'বুক করুন',
      filterAll: 'সব স্থান',
    },
    fallbackNotice: 'কিছু বিস্তারিত ঐতিহাসিক বিবরণ মূল ইংরেজি উৎসে প্রদর্শিত হচ্ছে।',
  },
  ta: {
    nav: {
      discover: 'ஆராய்க',
      planner: 'பயணத் திட்டம்',
      map: 'வரைபடம்',
      culture: 'கலாச்சாரம்',
      myTrips: 'என் பயணங்கள்',
      account: 'கணக்கு',
      signIn: 'உள்நுழை',
    },
    hero: {
      kicker: 'மத்தியப் பிரதேசம் · இந்தியாவின் இதயம்',
      headline: 'அற்புத இந்தியாவின் இதயம்',
      subheading:
        'யுனெஸ்கோ பாரம்பரிய கோயில்கள், புலிகள் காப்பகங்கள், புனித நர்மதா படித்துறைகள் மற்றும் பாரம்பரிய கைவினைகளைக் காணுங்கள்.',
      searchPlaceholder: 'கஜுராஹோ, கான்ஹா, ஓர்ச்சா, உஜ்ஜைன் அல்லது மாண்டு தேடுங்கள்...',
      ctaExplore: 'இடங்களைக் காண்க',
      ctaPlan: 'AI பயணத் திட்டம்',
    },
    sections: {
      experiencesTitle: 'அனுபவம் வாரியாக மத்தியப் பிரதேசம்',
      lovedTitle: 'மிகவும் விரும்பப்படும் இடங்கள்',
      recommendedTitle: 'உங்களுக்கான பரிந்துரைகள்',
      hiddenGemsTitle: 'அறியப்படாத அழகிய இடங்கள்',
      plannerTitle: 'MP ஸ்மார்ட் டிரிப் பிளானர்',
      mapTitle: 'மத்தியப் பிரதேச வரைபடம்',
      cultureTitle: 'திருவிழாக்கள், உணவு மற்றும் கைவினை',
      safetyTitle: 'பயணப் பாதுகாப்பு மற்றும் அவசர உதவி',
      myTripsTitle: 'என் பயணங்கள் மற்றும் கடவுச்சீட்டு',
    },
    actions: {
      search: 'தேடு',
      viewDetails: 'விவரம் காண்க',
      saveWishlist: 'சேமி',
      saved: 'சேமிக்கப்பட்டது',
      addToTrip: 'பயணத்தில் சேர்',
      generateTrip: 'AI திட்டம் உருவாக்கு',
      askMitra: 'MP மித்ரா',
      emergencySos: 'SOS பாதுகாப்பு',
      bookExperience: 'முன்பதிவு',
      filterAll: 'அனைத்து இடங்கள்',
    },
    fallbackNotice: 'விரிவான வரலாற்றுக் குறிப்புகள் ஆங்கில மூலத்தில் காட்டப்பட்டுள்ளன.',
  },
  te: {
    nav: {
      discover: 'అన్వేషించు',
      planner: 'ట్రిప్ ప్లానర్',
      map: 'మ్యాప్',
      culture: 'సంస్కృతి',
      myTrips: 'నా యాత్రలు',
      account: 'ఖాతా',
      signIn: 'సైన్ ఇన్',
    },
    hero: {
      kicker: 'మధ్యప్రదేశ్ · అద్భుత భారతదేశ హృదయం',
      headline: 'అద్భుత భారతదేశ హృదయం',
      subheading:
        'యునెస్కో వారసత్వ ఆలయాలు, పులుల అభయారణ్యాలు, పవిత్ర నర్మదా ఘాట్‌లు మరియు జీవంతమైన హస్తకళలను అన్వేషించండి.',
      searchPlaceholder: 'ఖజురాహో, కాన్హా, ఓర్చా, ఉజ్జయిని లేదా మాండు వెతకండి...',
      ctaExplore: 'ప్రదేశాలను చూడండి',
      ctaPlan: 'AI తో ట్రిప్ ప్లాన్',
    },
    sections: {
      experiencesTitle: 'అనుభవం ప్రకారం మధ్యప్రదేశ్',
      lovedTitle: 'అత్యంత ప్రజాదరణ పొందిన ప్రదేశాలు',
      recommendedTitle: 'మీ కోసం ప్రత్యేక సిఫార్సులు',
      hiddenGemsTitle: 'దాగి ఉన్న అద్భుత ప్రదేశాలు',
      plannerTitle: 'MP స్మార్ట్ ట్రిప్ ప్లానర్',
      mapTitle: 'మధ్యప్రదేశ్ ఇంటరాక్టివ్ మ్యాప్',
      cultureTitle: 'పండుగలు, ఆహారం & హస్తకళలు',
      safetyTitle: 'ప్రయాణ భద్రత & అత్యవసర సహాయం',
      myTripsTitle: 'నా యాత్రలు & పాస్‌పోర్ట్',
    },
    actions: {
      search: 'వెతకండి',
      viewDetails: 'వివరాలు చూడండి',
      saveWishlist: 'సేవ్ చేయండి',
      saved: 'సేవ్ అయింది',
      addToTrip: 'యాత్రలో చేర్చు',
      generateTrip: 'AI ప్లాన్ రూపొందించు',
      askMitra: 'MP మిత్ర',
      emergencySos: 'SOS భద్రత',
      bookExperience: 'బుక్ చేయండి',
      filterAll: 'అన్ని ప్రదేశాలు',
    },
    fallbackNotice: 'కొన్ని వివరణాత్మక చారిత్రక వివరాలు ఆంగ్ల మూలంలో చూపబడ్డాయి.',
  },
  kn: {
    nav: {
      discover: 'ಅನ್ವೇಷಿಸಿ',
      planner: 'ಪ್ರವಾಸ ಯೋಜನೆ',
      map: 'ನಕ್ಷೆ',
      culture: 'ಸಂಸ್ಕೃತಿ',
      myTrips: 'ನನ್ನ ಪ್ರವಾಸಗಳು',
      account: 'ಖಾತೆ',
      signIn: 'ಸೈನ್ ಇನ್',
    },
    hero: {
      kicker: 'ಮಧ್ಯಪ್ರದೇಶ · ಭಾರತದ ಹೃದಯ',
      headline: 'ಅದ್ಭುತ ಭಾರತದ ಹೃದಯ',
      subheading:
        'ಯುನೆಸ್ಕೋ ಪರಂಪರೆಯ ದೇವಾಲಯಗಳು, ಹುಲಿ ಅಭಯಾರಣ್ಯಗಳು, ಪವಿತ್ರ ನರ್ಮದಾ ಘಾಟ್‌ಗಳು ಮತ್ತು ಕರಕುಶಲ ಕಲೆಗಳನ್ನು ಅನ್ವೇಷಿಸಿ.',
      searchPlaceholder: 'ಖಜುರಾಹೊ, ಕಾನ್ಹಾ, ಓರ್ಛಾ, ಉಜ್ಜಯಿನಿ ಅಥವಾ ಮಾಂಡು ಹುಡುಕಿ...',
      ctaExplore: 'ಸ್ಥಳಗಳನ್ನು ನೋಡಿ',
      ctaPlan: 'AI ಪ್ರವಾಸ ಯೋಜಿಸಿ',
    },
    sections: {
      experiencesTitle: 'ಅನುಭವದ ಪ್ರಕಾರ ಮಧ್ಯಪ್ರದೇಶ',
      lovedTitle: 'ಅತ್ಯಂತ ಜನಪ್ರಿಯ ಸ್ಥಳಗಳು',
      recommendedTitle: 'ನಿಮಗಾಗಿ ವಿಶೇಷ ಶಿಫಾರಸುಗಳು',
      hiddenGemsTitle: 'ಅಜ್ಞಾತ ಸುಂದರ ತಾಣಗಳು',
      plannerTitle: 'MP ಸ್ಮಾರ್ಟ್ ಟ್ರಿಪ್ ಪ್ಲಾನರ್',
      mapTitle: 'ಮಧ್ಯಪ್ರದೇಶ ಸಂವಾದಾತ್ಮಕ ನಕ್ಷೆ',
      cultureTitle: 'ಹಬ್ಬಗಳು, ಆಹಾರ ಮತ್ತು ಕರಕುಶಲತೆ',
      safetyTitle: 'ಪ್ರವಾಸ ಭದ್ರತೆ ಮತ್ತು ತುರ್ತು ಸಹಾಯ',
      myTripsTitle: 'ನನ್ನ ಪ್ರವಾಸಗಳು ಮತ್ತು ಪಾಸ್‌ಪೋರ್ಟ್',
    },
    actions: {
      search: 'ಹುಡುಕಿ',
      viewDetails: 'ವಿವರ ನೋಡಿ',
      saveWishlist: 'ಉಳಿಸಿ',
      saved: 'ಉಳಿಸಲಾಗಿದೆ',
      addToTrip: 'ಪ್ರವಾಸಕ್ಕೆ ಸೇರಿಸಿ',
      generateTrip: 'AI ಯೋಜನೆ ರಚಿಸಿ',
      askMitra: 'MP ಮಿತ್ರ',
      emergencySos: 'SOS ಭದ್ರತೆ',
      bookExperience: 'ಕಾಯ್ದಿರಿಸಿ',
      filterAll: 'ಎಲ್ಲಾ ಸ್ಥಳಗಳು',
    },
    fallbackNotice: 'ವಿವರವಾದ ಐತಿಹಾಸಿಕ ಮಾಹಿತಿಯನ್ನು ಮೂಲ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ತೋರಿಸಲಾಗಿದೆ.',
  },
};
