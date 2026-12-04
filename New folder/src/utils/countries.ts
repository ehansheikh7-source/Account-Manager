import { LanguageOption } from '../types/ledger';

export interface CountryLanguageEntry {
  countryCode: string;
  countryName: string;
  countryNameBn: string;
  langCode: string;
  locale: string;
  nativeName: string;
  englishLangName: string;
  dir?: 'ltr' | 'rtl';
}

export function countryCodeToFlag(countryCode: string): string {
  const clean = countryCode.trim().toUpperCase();
  if (clean.length !== 2) return '🌐';
  return String.fromCodePoint(
    127397 + clean.charCodeAt(0),
    127397 + clean.charCodeAt(1)
  );
}

export const DEFAULT_ENGLISH_OPTION: LanguageOption = {
  id: 'en',
  langCode: 'en',
  locale: 'en-US',
  countryCode: 'US',
  countryName: 'International',
  countryNameBn: 'আন্তর্জাতিক',
  nativeName: 'English',
  englishLangName: 'English',
  flag: '🌐',
  dir: 'ltr',
  locked: true,
};

export const DEFAULT_BENGALI_OPTION: LanguageOption = {
  id: 'bn',
  langCode: 'bn',
  locale: 'bn-BD',
  countryCode: 'BD',
  countryName: 'Bangladesh',
  countryNameBn: 'বাংলাদেশ',
  nativeName: 'বাংলা',
  englishLangName: 'Bengali',
  flag: '🇧🇩',
  dir: 'ltr',
  locked: false,
};

export const DEFAULT_LANGUAGE_OPTIONS: LanguageOption[] = [
  DEFAULT_ENGLISH_OPTION,
  DEFAULT_BENGALI_OPTION,
];

const RAW_COUNTRIES: Array<
  [
    countryCode: string,
    countryName: string,
    countryNameBn: string,
    langCode: string,
    nativeName: string,
    englishLangName: string,
    dir?: 'ltr' | 'rtl'
  ]
> = [
  ['AF', 'Afghanistan', 'আফগানিস্তান', 'fa', 'دری / پښتو', 'Dari / Pashto', 'rtl'],
  ['AL', 'Albania', 'আলবেনিয়া', 'sq', 'Shqip', 'Albanian'],
  ['DZ', 'Algeria', 'আলজেরিয়া', 'ar', 'العربية', 'Arabic', 'rtl'],
  ['AD', 'Andorra', 'অ্যান্ডোরা', 'ca', 'Català', 'Catalan'],
  ['AO', 'Angola', 'অ্যাঙ্গোলা', 'pt', 'Português', 'Portuguese'],
  ['AG', 'Antigua and Barbuda', 'অ্যান্টিগুয়া ও বারবুডা', 'en', 'English', 'English'],
  ['AR', 'Argentina', 'আর্জেন্টিনা', 'es', 'Español', 'Spanish'],
  ['AM', 'Armenia', 'আর্মেনিয়া', 'hy', 'Հայերեն', 'Armenian'],
  ['AU', 'Australia', 'অস্ট্রেলিয়া', 'en', 'English', 'English'],
  ['AT', 'Austria', 'অস্ট্রিয়া', 'de', 'Deutsch', 'German'],
  ['AZ', 'Azerbaijan', 'আজারবাইজান', 'az', 'Azərbaycan', 'Azerbaijani'],
  ['BS', 'Bahamas', 'বাহামাস', 'en', 'English', 'English'],
  ['BH', 'Bahrain', 'বাহরাইন', 'ar', 'العربية', 'Arabic', 'rtl'],
  ['BD', 'Bangladesh', 'বাংলাদেশ', 'bn', 'বাংলা', 'Bengali'],
  ['BB', 'Barbados', 'বার্বাডোস', 'en', 'English', 'English'],
  ['BY', 'Belarus', 'বেলারুশ', 'be', 'Беларуская', 'Belarusian'],
  ['BE', 'Belgium', 'বেলজিয়াম', 'nl', 'Nederlands / Français', 'Dutch / French'],
  ['BZ', 'Belize', 'বেলিজ', 'en', 'English', 'English'],
  ['BJ', 'Benin', 'বেনিন', 'fr', 'Français', 'French'],
  ['BT', 'Bhutan', 'ভুটান', 'dz', 'རྫོང་ཁ', 'Dzongkha'],
  ['BO', 'Bolivia', 'বলিভিয়া', 'es', 'Español', 'Spanish'],
  ['BA', 'Bosnia and Herzegovina', 'বসনিয়া ও হার্জেগোভিনা', 'bs', 'Bosanski', 'Bosnian'],
  ['BW', 'Botswana', 'বতসোয়ানা', 'en', 'English', 'English'],
  ['BR', 'Brazil', 'ব্রাজিল', 'pt', 'Português', 'Portuguese'],
  ['BN', 'Brunei', 'ব্রুনাই', 'ms', 'Bahasa Melayu', 'Malay'],
  ['BG', 'Bulgaria', 'বুলগেরিয়া', 'bg', 'Български', 'Bulgarian'],
  ['BF', 'Burkina Faso', 'বুর্কিনা ফাসো', 'fr', 'Français', 'French'],
  ['BI', 'Burundi', 'বুরুন্ডি', 'fr', 'Français / Kirundi', 'French'],
  ['CV', 'Cabo Verde', 'কাবো ভার্দে', 'pt', 'Português', 'Portuguese'],
  ['KH', 'Cambodia', 'কম্বোডিয়া', 'km', 'ភាសាខ្មែរ', 'Khmer'],
  ['CM', 'Cameroon', 'ক্যামেরুন', 'fr', 'Français / English', 'French / English'],
  ['CA', 'Canada', 'কানাডা', 'en', 'English / Français', 'English / French'],
  ['CF', 'Central African Republic', 'মধ্য আফ্রিকান প্রজাতন্ত্র', 'fr', 'Français', 'French'],
  ['TD', 'Chad', 'চাদ', 'fr', 'Français / العربية', 'French / Arabic'],
  ['CL', 'Chile', 'চিলি', 'es', 'Español', 'Spanish'],
  ['CN', 'China', 'চীন', 'zh', '中文', 'Chinese'],
  ['CO', 'Colombia', 'কলম্বিয়া', 'es', 'Español', 'Spanish'],
  ['KM', 'Comoros', 'কোমোরোস', 'ar', 'العربية / Français', 'Arabic', 'rtl'],
  ['CG', 'Congo', 'কঙ্গো', 'fr', 'Français', 'French'],
  ['CD', 'Congo (DR)', 'গণতান্ত্রিক কঙ্গো', 'fr', 'Français', 'French'],
  ['CR', 'Costa Rica', 'কোস্টা রিকা', 'es', 'Español', 'Spanish'],
  ['CI', "Côte d'Ivoire", 'আইভরি কোস্ট', 'fr', 'Français', 'French'],
  ['HR', 'Croatia', 'ক্রোয়েশিয়া', 'hr', 'Hrvatski', 'Croatian'],
  ['CU', 'Cuba', 'কিউবা', 'es', 'Español', 'Spanish'],
  ['CY', 'Cyprus', 'সাইপ্রাস', 'el', 'Ελληνικά / Türkçe', 'Greek'],
  ['CZ', 'Czechia', 'চেকিয়া', 'cs', 'Čeština', 'Czech'],
  ['DK', 'Denmark', 'ডেনমার্ক', 'da', 'Dansk', 'Danish'],
  ['DJ', 'Djibouti', 'জিবুতি', 'fr', 'Français / العربية', 'French'],
  ['DM', 'Dominica', 'ডোমিনিকা', 'en', 'English', 'English'],
  ['DO', 'Dominican Republic', 'ডোমিনিকান প্রজাতন্ত্র', 'es', 'Español', 'Spanish'],
  ['EC', 'Ecuador', 'ইকুয়েডর', 'es', 'Español', 'Spanish'],
  ['EG', 'Egypt', 'মিশর', 'ar', 'العربية', 'Arabic', 'rtl'],
  ['SV', 'El Salvador', 'এল সালভাদর', 'es', 'Español', 'Spanish'],
  ['GQ', 'Equatorial Guinea', 'বিষুবীয় গিনি', 'es', 'Español', 'Spanish'],
  ['ER', 'Eritrea', 'ইরিত্রিয়া', 'ti', 'ትግርኛ', 'Tigrinya'],
  ['EE', 'Estonia', 'এস্তোনিয়া', 'et', 'Eesti', 'Estonian'],
  ['SZ', 'Eswatini', 'ইসোয়াতিনি', 'en', 'English / siSwati', 'English'],
  ['ET', 'Ethiopia', 'ইথিওপিয়া', 'am', 'አማርኛ', 'Amharic'],
  ['FJ', 'Fiji', 'ফিজি', 'en', 'English / Vosa Vakaviti', 'English'],
  ['FI', 'Finland', 'ফিনল্যান্ড', 'fi', 'Suomi', 'Finnish'],
  ['FR', 'France', 'ফ্রান্স', 'fr', 'Français', 'French'],
  ['GA', 'Gabon', 'গ্যাবন', 'fr', 'Français', 'French'],
  ['GM', 'Gambia', 'গাম্বিয়া', 'en', 'English', 'English'],
  ['GE', 'Georgia', 'জর্জিয়া', 'ka', 'ქართული', 'Georgian'],
  ['DE', 'Germany', 'জার্মানি', 'de', 'Deutsch', 'German'],
  ['GH', 'Ghana', 'ঘানা', 'en', 'English', 'English'],
  ['GR', 'Greece', 'গ্রিস', 'el', 'Ελληνικά', 'Greek'],
  ['GD', 'Grenada', 'গ্রেনাডা', 'en', 'English', 'English'],
  ['GT', 'Guatemala', 'গুয়াতেমালা', 'es', 'Español', 'Spanish'],
  ['GN', 'Guinea', 'গিনি', 'fr', 'Français', 'French'],
  ['GW', 'Guinea-Bissau', 'গিনি-বিসাউ', 'pt', 'Português', 'Portuguese'],
  ['GY', 'Guyana', 'গায়ানা', 'en', 'English', 'English'],
  ['HT', 'Haiti', 'হাইতি', 'fr', 'Français / Kreyòl', 'French'],
  ['HN', 'Honduras', 'হন্ডুরাস', 'es', 'Español', 'Spanish'],
  ['HK', 'Hong Kong', 'হংকং', 'zh', '繁體中文', 'Chinese'],
  ['HU', 'Hungary', 'হাঙ্গেরি', 'hu', 'Magyar', 'Hungarian'],
  ['IS', 'Iceland', 'আইসল্যান্ড', 'is', 'Íslenska', 'Icelandic'],
  ['IN', 'India', 'ভারত', 'hi', 'हिन्दी', 'Hindi'],
  ['ID', 'Indonesia', 'ইন্দোনেশিয়া', 'id', 'Bahasa Indonesia', 'Indonesian'],
  ['IR', 'Iran', 'ইরান', 'fa', 'فارسی', 'Persian', 'rtl'],
  ['IQ', 'Iraq', 'ইরাক', 'ar', 'العربية', 'Arabic', 'rtl'],
  ['IE', 'Ireland', 'আয়ারল্যান্ড', 'en', 'English / Gaeilge', 'English'],
  ['IL', 'Israel', 'ইসরায়েল', 'he', 'עברית', 'Hebrew', 'rtl'],
  ['IT', 'Italy', 'ইতালি', 'it', 'Italiano', 'Italian'],
  ['JM', 'Jamaica', 'জ্যামাইকা', 'en', 'English', 'English'],
  ['JP', 'Japan', 'জাপান', 'ja', '日本語', 'Japanese'],
  ['JO', 'Jordan', 'জর্ডান', 'ar', 'العربية', 'Arabic', 'rtl'],
  ['KZ', 'Kazakhstan', 'কাজাখস্তান', 'kk', 'Қазақша', 'Kazakh'],
  ['KE', 'Kenya', 'কেনিয়া', 'sw', 'Kiswahili', 'Swahili'],
  ['KI', 'Kiribati', 'কিরিবাতি', 'en', 'English', 'English'],
  ['XK', 'Kosovo', 'কসোভো', 'sq', 'Shqip', 'Albanian'],
  ['KW', 'Kuwait', 'কুয়েত', 'ar', 'العربية', 'Arabic', 'rtl'],
  ['KG', 'Kyrgyzstan', 'কিরগিজস্তান', 'ky', 'Кыргызча', 'Kyrgyz'],
  ['LA', 'Laos', 'লাওস', 'lo', 'ລາວ', 'Lao'],
  ['LV', 'Latvia', 'লাতভিয়া', 'lv', 'Latviešu', 'Latvian'],
  ['LB', 'Lebanon', 'লেবানন', 'ar', 'العربية', 'Arabic', 'rtl'],
  ['LS', 'Lesotho', 'লেসোথো', 'en', 'English / Sesotho', 'English'],
  ['LR', 'Liberia', 'লাইবেরিয়া', 'en', 'English', 'English'],
  ['LY', 'Libya', 'লিবিয়া', 'ar', 'العربية', 'Arabic', 'rtl'],
  ['LI', 'Liechtenstein', 'লিশটেনস্টাইন', 'de', 'Deutsch', 'German'],
  ['LT', 'Lithuania', 'লিথুয়ানিয়া', 'lt', 'Lietuvių', 'Lithuanian'],
  ['LU', 'Luxembourg', 'লুক্সেমবার্গ', 'fr', 'Français / Lëtzebuergesch', 'French'],
  ['MG', 'Madagascar', 'মাদাগাস্কার', 'mg', 'Malagasy', 'Malagasy'],
  ['MW', 'Malawi', 'মালাউই', 'en', 'English / Chichewa', 'English'],
  ['MY', 'Malaysia', 'মালয়েশিয়া', 'ms', 'Bahasa Melayu', 'Malay'],
  ['MV', 'Maldives', 'মালদ্বীপ', 'dv', 'ދިވެހި', 'Dhivehi', 'rtl'],
  ['ML', 'Mali', 'মালি', 'fr', 'Français', 'French'],
  ['MT', 'Malta', 'মাল্টা', 'mt', 'Malti', 'Maltese'],
  ['MH', 'Marshall Islands', 'মার্শাল দ্বীপপুঞ্জ', 'en', 'English', 'English'],
  ['MR', 'Mauritania', 'মৌরিতানিয়া', 'ar', 'العربية', 'Arabic', 'rtl'],
  ['MU', 'Mauritius', 'মরিশাস', 'en', 'English / Français', 'English'],
  ['MX', 'Mexico', 'মেক্সিকো', 'es', 'Español', 'Spanish'],
  ['FM', 'Micronesia', 'মাইক্রোনেশিয়া', 'en', 'English', 'English'],
  ['MD', 'Moldova', 'মলদোভা', 'ro', 'Română', 'Romanian'],
  ['MC', 'Monaco', 'মোনাকো', 'fr', 'Français', 'French'],
  ['MN', 'Mongolia', 'মঙ্গোলিয়া', 'mn', 'Монгол', 'Mongolian'],
  ['ME', 'Montenegro', 'মন্টিনিগ্রো', 'sr', 'Crnogorski', 'Montenegrin'],
  ['MA', 'Morocco', 'মরক্কো', 'ar', 'العربية', 'Arabic', 'rtl'],
  ['MZ', 'Mozambique', 'মোজাম্বিক', 'pt', 'Português', 'Portuguese'],
  ['MM', 'Myanmar', 'মিয়ানমার', 'my', 'မြန်မာဘာသာ', 'Burmese'],
  ['NA', 'Namibia', 'নামিবিয়া', 'en', 'English', 'English'],
  ['NR', 'Nauru', 'নাউরু', 'en', 'English', 'English'],
  ['NP', 'Nepal', 'নেপাল', 'ne', 'नेपाली', 'Nepali'],
  ['NL', 'Netherlands', 'নেদারল্যান্ডস', 'nl', 'Nederlands', 'Dutch'],
  ['NZ', 'New Zealand', 'নিউজিল্যান্ড', 'en', 'English', 'English'],
  ['NI', 'Nicaragua', 'নিকারাগুয়া', 'es', 'Español', 'Spanish'],
  ['NE', 'Niger', 'নাইজার', 'fr', 'Français', 'French'],
  ['NG', 'Nigeria', 'নাইজেরিয়া', 'en', 'English', 'English'],
  ['KP', 'North Korea', 'উত্তর কোরিয়া', 'ko', '조선어', 'Korean'],
  ['MK', 'North Macedonia', 'উত্তর মেসিডোনিয়া', 'mk', 'Македонски', 'Macedonian'],
  ['NO', 'Norway', 'নরওয়ে', 'nb', 'Norsk', 'Norwegian'],
  ['OM', 'Oman', 'ওমান', 'ar', 'العربية', 'Arabic', 'rtl'],
  ['PK', 'Pakistan', 'পাকিস্তান', 'ur', 'اردو', 'Urdu', 'rtl'],
  ['PW', 'Palau', 'পালাউ', 'en', 'English', 'English'],
  ['PS', 'Palestine', 'ফিলিস্তিন', 'ar', 'العربية', 'Arabic', 'rtl'],
  ['PA', 'Panama', 'পানামা', 'es', 'Español', 'Spanish'],
  ['PG', 'Papua New Guinea', 'পাপুয়া নিউ গিনি', 'en', 'English', 'English'],
  ['PY', 'Paraguay', 'প্যারাগুয়ে', 'es', 'Español', 'Spanish'],
  ['PE', 'Peru', 'পেরু', 'es', 'Español', 'Spanish'],
  ['PH', 'Philippines', 'ফিলিপাইন', 'tl', 'Filipino', 'Filipino'],
  ['PL', 'Poland', 'পোল্যান্ড', 'pl', 'Polski', 'Polish'],
  ['PT', 'Portugal', 'পর্তুগাল', 'pt', 'Português', 'Portuguese'],
  ['QA', 'Qatar', 'কাতার', 'ar', 'العربية', 'Arabic', 'rtl'],
  ['RO', 'Romania', 'রোমানিয়া', 'ro', 'Română', 'Romanian'],
  ['RU', 'Russia', 'রাশিয়া', 'ru', 'Русский', 'Russian'],
  ['RW', 'Rwanda', 'রুয়ান্ডা', 'rw', 'Ikinyarwanda', 'Kinyarwanda'],
  ['KN', 'Saint Kitts and Nevis', 'সেন্ট কিটস ও নেভিস', 'en', 'English', 'English'],
  ['LC', 'Saint Lucia', 'সেন্ট লুসিয়া', 'en', 'English', 'English'],
  ['VC', 'Saint Vincent & Grenadines', 'সেন্ট ভিনসেন্ট', 'en', 'English', 'English'],
  ['WS', 'Samoa', 'সামোয়া', 'sm', 'Gagana Samoa', 'Samoan'],
  ['SM', 'San Marino', 'সান মারিনো', 'it', 'Italiano', 'Italian'],
  ['ST', 'São Tomé and Príncipe', 'সাও তোমে ও প্রিন্সিপে', 'pt', 'Português', 'Portuguese'],
  ['SA', 'Saudi Arabia', 'সৌদি আরব', 'ar', 'العربية', 'Arabic', 'rtl'],
  ['SN', 'Senegal', 'সেনেগাল', 'fr', 'Français', 'French'],
  ['RS', 'Serbia', 'সার্বিয়া', 'sr', 'Српски', 'Serbian'],
  ['SC', 'Seychelles', 'সেশেলস', 'fr', 'Français / English', 'French'],
  ['SL', 'Sierra Leone', 'সিয়েরা লিওন', 'en', 'English', 'English'],
  ['SG', 'Singapore', 'সিঙ্গাপুর', 'en', 'English / Melayu', 'English'],
  ['SK', 'Slovakia', 'স্লোভাকিয়া', 'sk', 'Slovenčina', 'Slovak'],
  ['SI', 'Slovenia', 'স্লোভেনিয়া', 'sl', 'Slovenščina', 'Slovenian'],
  ['SB', 'Solomon Islands', 'সলোমন দ্বীপপুঞ্জ', 'en', 'English', 'English'],
  ['SO', 'Somalia', 'সোমালিয়া', 'so', 'Soomaali', 'Somali'],
  ['ZA', 'South Africa', 'দক্ষিণ আফ্রিকা', 'en', 'English / isiZulu', 'English'],
  ['KR', 'South Korea', 'দক্ষিণ কোরিয়া', 'ko', '한국어', 'Korean'],
  ['SS', 'South Sudan', 'দক্ষিণ সুদান', 'en', 'English', 'English'],
  ['ES', 'Spain', 'স্পেন', 'es', 'Español', 'Spanish'],
  ['LK', 'Sri Lanka', 'শ্রীলঙ্কা', 'si', 'සිංහල', 'Sinhala'],
  ['SD', 'Sudan', 'সুদান', 'ar', 'العربية', 'Arabic', 'rtl'],
  ['SR', 'Suriname', 'সুরিনাম', 'nl', 'Nederlands', 'Dutch'],
  ['SE', 'Sweden', 'সুইডেন', 'sv', 'Svenska', 'Swedish'],
  ['CH', 'Switzerland', 'সুইজারল্যান্ড', 'de', 'Deutsch / Français', 'German / French'],
  ['SY', 'Syria', 'সিরিয়া', 'ar', 'العربية', 'Arabic', 'rtl'],
  ['TW', 'Taiwan', 'তাইওয়ান', 'zh', '繁體中文', 'Chinese'],
  ['TJ', 'Tajikistan', 'তাজিকিস্তান', 'tg', 'Тоҷикӣ', 'Tajik'],
  ['TZ', 'Tanzania', 'তানজানিয়া', 'sw', 'Kiswahili', 'Swahili'],
  ['TH', 'Thailand', 'থাইল্যান্ড', 'th', 'ภาษาไทย', 'Thai'],
  ['TL', 'Timor-Leste', 'পূর্ব তিমুর', 'pt', 'Português', 'Portuguese'],
  ['TG', 'Togo', 'টোগো', 'fr', 'Français', 'French'],
  ['TO', 'Tonga', 'টোঙ্গা', 'to', 'Lea faka-Tonga', 'Tongan'],
  ['TT', 'Trinidad and Tobago', 'ত্রিনিদাদ ও টোবাগো', 'en', 'English', 'English'],
  ['TN', 'Tunisia', 'তিউনিসিয়া', 'ar', 'العربية', 'Arabic', 'rtl'],
  ['TR', 'Turkey', 'তুরস্ক', 'tr', 'Türkçe', 'Turkish'],
  ['TM', 'Turkmenistan', 'তুর্কমেনিস্তান', 'tk', 'Türkmençe', 'Turkmen'],
  ['TV', 'Tuvalu', 'টুভালু', 'en', 'English', 'English'],
  ['UG', 'Uganda', 'উগান্ডা', 'en', 'English / Luganda', 'English'],
  ['UA', 'Ukraine', 'ইউক্রেন', 'uk', 'Українська', 'Ukrainian'],
  ['AE', 'United Arab Emirates', 'সংযুক্ত আরব আমিরাত', 'ar', 'العربية', 'Arabic', 'rtl'],
  ['GB', 'United Kingdom', 'যুক্তরাজ্য', 'en', 'English', 'English'],
  ['US', 'United States', 'যুক্তরাষ্ট্র', 'en', 'English', 'English'],
  ['UY', 'Uruguay', 'উরুগুয়ে', 'es', 'Español', 'Spanish'],
  ['UZ', 'Uzbekistan', 'উজবেকিস্তান', 'uz', "O'zbekcha", 'Uzbek'],
  ['VU', 'Vanuatu', 'ভানুয়াতু', 'bi', 'Bislama / English', 'Bislama'],
  ['VA', 'Vatican City', 'ভ্যাটিকান সিটি', 'it', 'Italiano / Latina', 'Italian'],
  ['VE', 'Venezuela', 'ভেনেজুয়েলা', 'es', 'Español', 'Spanish'],
  ['VN', 'Vietnam', 'ভিয়েতনাম', 'vi', 'Tiếng Việt', 'Vietnamese'],
  ['YE', 'Yemen', 'ইয়েমেন', 'ar', 'العربية', 'Arabic', 'rtl'],
  ['ZM', 'Zambia', 'জাম্বিয়া', 'en', 'English', 'English'],
  ['ZW', 'Zimbabwe', 'জিম্বাবুয়ে', 'en', 'English', 'English'],
];

export const ALL_COUNTRIES: CountryLanguageEntry[] = RAW_COUNTRIES.map(
  ([countryCode, countryName, countryNameBn, langCode, nativeName, englishLangName, dir]) => ({
    countryCode,
    countryName,
    countryNameBn,
    langCode,
    locale: `${langCode}-${countryCode}`,
    nativeName,
    englishLangName,
    dir: dir ?? 'ltr',
  })
);

export function countryEntryToLanguageOption(entry: CountryLanguageEntry): LanguageOption {
  const id =
    entry.countryCode === 'BD' && entry.langCode === 'bn'
      ? 'bn'
      : `${entry.langCode}-${entry.countryCode}`;

  return {
    id,
    langCode: entry.langCode,
    locale: entry.locale,
    countryCode: entry.countryCode,
    countryName: entry.countryName,
    countryNameBn: entry.countryNameBn,
    nativeName: entry.nativeName,
    englishLangName: entry.englishLangName,
    flag: countryCodeToFlag(entry.countryCode),
    dir: entry.dir ?? 'ltr',
    locked: false,
  };
}

export function extractLangCode(langId: string): string {
  const clean = (langId || 'en').trim();
  if (!clean) return 'en';
  const dashIdx = clean.indexOf('-');
  return dashIdx === -1 ? clean.toLowerCase() : clean.slice(0, dashIdx).toLowerCase();
}

export function isBengaliLanguage(langId: string): boolean {
  return extractLangCode(langId) === 'bn';
}

export function resolveLocale(langId: string): string {
  const clean = (langId || 'en').trim();
  if (clean === 'en') return 'en-US';
  if (clean === 'bn') return 'bn-BD';
  return clean || 'en-US';
}

export function resolveTextDir(langId: string): 'ltr' | 'rtl' {
  const code = extractLangCode(langId);
  if (code === 'ar' || code === 'ur' || code === 'fa' || code === 'he' || code === 'dv') {
    return 'rtl';
  }
  return 'ltr';
}
