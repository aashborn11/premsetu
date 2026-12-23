/** Birth places for the kundali: the main towns of India with latitude and longitude. All use Indian time (UTC+5:30). */
export type City = { id: string; name: string; hi: string; lat: number; lon: number };

export const CITIES: City[] = [
  ["agartala", "Agartala", "अगरतला", 23.83, 91.28], ["agra", "Agra", "आगरा", 27.18, 78.01], ["ahmedabad", "Ahmedabad", "अहमदाबाद", 23.03, 72.58],
  ["aizawl", "Aizawl", "आइज़ोल", 23.73, 92.72], ["ajmer", "Ajmer", "अजमेर", 26.45, 74.64], ["aligarh", "Aligarh", "अलीगढ़", 27.88, 78.08],
  ["amritsar", "Amritsar", "अमृतसर", 31.63, 74.87], ["ayodhya", "Ayodhya", "अयोध्या", 26.8, 82.2], ["bareilly", "Bareilly", "बरेली", 28.37, 79.43],
  ["belagavi", "Belagavi", "बेलगावी", 15.85, 74.5], ["bengaluru", "Bengaluru", "बेंगलुरु", 12.97, 77.59], ["bhopal", "Bhopal", "भोपाल", 23.26, 77.41],
  ["bhubaneswar", "Bhubaneswar", "भुवनेश्वर", 20.3, 85.82], ["bikaner", "Bikaner", "बीकानेर", 28.02, 73.31], ["bilaspur", "Bilaspur", "बिलासपुर", 22.08, 82.15],
  ["chandigarh", "Chandigarh", "चंडीगढ़", 30.73, 76.78], ["chennai", "Chennai", "चेन्नई", 13.08, 80.27], ["aurangabad", "Chhatrapati Sambhajinagar", "छत्रपति संभाजीनगर", 19.88, 75.34],
  ["coimbatore", "Coimbatore", "कोयंबटूर", 11.02, 76.96], ["cuttack", "Cuttack", "कटक", 20.46, 85.88], ["darjeeling", "Darjeeling", "दार्जिलिंग", 27.04, 88.26],
  ["dehradun", "Dehradun", "देहरादून", 30.32, 78.03], ["delhi", "Delhi", "दिल्ली", 28.61, 77.21], ["dhanbad", "Dhanbad", "धनबाद", 23.8, 86.43],
  ["dibrugarh", "Dibrugarh", "डिब्रूगढ़", 27.47, 94.91], ["durgapur", "Durgapur", "दुर्गापुर", 23.52, 87.31], ["etawah", "Etawah", "इटावा", 26.78, 79.02],
  ["faridabad", "Faridabad", "फ़रीदाबाद", 28.41, 77.32], ["firozabad", "Firozabad", "फ़िरोज़ाबाद", 27.15, 78.4], ["gandhinagar", "Gandhinagar", "गांधीनगर", 23.22, 72.64],
  ["gangtok", "Gangtok", "गंगटोक", 27.33, 88.61], ["gaya", "Gaya", "गया", 24.8, 85], ["ghaziabad", "Ghaziabad", "ग़ाज़ियाबाद", 28.67, 77.45],
  ["gorakhpur", "Gorakhpur", "गोरखपुर", 26.76, 83.37], ["guntur", "Guntur", "गुंटूर", 16.31, 80.44], ["gurugram", "Gurugram", "गुरुग्राम", 28.46, 77.03],
  ["guwahati", "Guwahati", "गुवाहाटी", 26.14, 91.74], ["gwalior", "Gwalior", "ग्वालियर", 26.22, 78.18], ["haldwani", "Haldwani", "हल्द्वानी", 29.22, 79.51],
  ["haridwar", "Haridwar", "हरिद्वार", 29.95, 78.16], ["hisar", "Hisar", "हिसार", 29.15, 75.72], ["hubli", "Hubballi", "हुबली", 15.36, 75.12],
  ["hyderabad", "Hyderabad", "हैदराबाद", 17.39, 78.49], ["imphal", "Imphal", "इंफाल", 24.82, 93.94], ["indore", "Indore", "इंदौर", 22.72, 75.86],
  ["itanagar", "Itanagar", "ईटानगर", 27.09, 93.62], ["jabalpur", "Jabalpur", "जबलपुर", 23.18, 79.95], ["jaipur", "Jaipur", "जयपुर", 26.91, 75.79],
  ["jalandhar", "Jalandhar", "जालंधर", 31.33, 75.58], ["jammu", "Jammu", "जम्मू", 32.73, 74.86], ["jamshedpur", "Jamshedpur", "जमशेदपुर", 22.8, 86.2],
  ["jhansi", "Jhansi", "झाँसी", 25.45, 78.57], ["jodhpur", "Jodhpur", "जोधपुर", 26.24, 73.02], ["kanpur", "Kanpur", "कानपुर", 26.45, 80.33],
  ["karnal", "Karnal", "करनाल", 29.69, 76.98], ["kochi", "Kochi", "कोच्चि", 9.93, 76.27], ["kohima", "Kohima", "कोहिमा", 25.67, 94.11],
  ["kolhapur", "Kolhapur", "कोल्हापुर", 16.7, 74.24], ["kolkata", "Kolkata", "कोलकाता", 22.57, 88.36], ["kota", "Kota", "कोटा", 25.18, 75.83],
  ["kozhikode", "Kozhikode", "कोझिकोड", 11.26, 75.78], ["leh", "Leh", "लेह", 34.15, 77.58], ["lucknow", "Lucknow", "लखनऊ", 26.85, 80.95],
  ["ludhiana", "Ludhiana", "लुधियाना", 30.9, 75.86], ["madurai", "Madurai", "मदुरै", 9.93, 78.12], ["mangaluru", "Mangaluru", "मंगलुरु", 12.91, 74.86],
  ["margao", "Margao", "मडगाँव", 15.27, 73.96], ["mathura", "Mathura", "मथुरा", 27.49, 77.67], ["meerut", "Meerut", "मेरठ", 28.98, 77.71],
  ["moradabad", "Moradabad", "मुरादाबाद", 28.84, 78.77], ["mumbai", "Mumbai", "मुंबई", 19.08, 72.88], ["muzaffarnagar", "Muzaffarnagar", "मुज़फ़्फ़रनगर", 29.47, 77.7],
  ["muzaffarpur", "Muzaffarpur", "मुज़फ़्फ़रपुर", 26.12, 85.39], ["mysuru", "Mysuru", "मैसूरु", 12.3, 76.64], ["nagpur", "Nagpur", "नागपुर", 21.15, 79.09],
  ["nashik", "Nashik", "नासिक", 20, 73.79], ["nellore", "Nellore", "नेल्लोर", 14.44, 79.99], ["noida", "Noida", "नोएडा", 28.54, 77.39],
  ["panaji", "Panaji", "पणजी", 15.49, 73.83], ["panipat", "Panipat", "पानीपत", 29.39, 76.97], ["patiala", "Patiala", "पटियाला", 30.34, 76.39],
  ["patna", "Patna", "पटना", 25.59, 85.14], ["portblair", "Port Blair", "पोर्ट ब्लेयर", 11.62, 92.73], ["allahabad", "Prayagraj", "प्रयागराज", 25.44, 81.85],
  ["puducherry", "Puducherry", "पुदुचेरी", 11.94, 79.81], ["pune", "Pune", "पुणे", 18.52, 73.86], ["puri", "Puri", "पुरी", 19.81, 85.83],
  ["raipur", "Raipur", "रायपुर", 21.25, 81.63], ["rajkot", "Rajkot", "राजकोट", 22.3, 70.8], ["ranchi", "Ranchi", "राँची", 23.34, 85.31],
  ["rewa", "Rewa", "रीवा", 24.53, 81.3], ["rishikesh", "Rishikesh", "ऋषिकेश", 30.09, 78.27], ["rohtak", "Rohtak", "रोहतक", 28.9, 76.61],
  ["rourkela", "Rourkela", "राउरकेला", 22.26, 84.85], ["saharanpur", "Saharanpur", "सहारनपुर", 29.96, 77.55], ["salem", "Salem", "सेलम", 11.66, 78.15],
  ["sambalpur", "Sambalpur", "संबलपुर", 21.47, 83.97], ["shillong", "Shillong", "शिलांग", 25.58, 91.89], ["shimla", "Shimla", "शिमला", 31.1, 77.17],
  ["silchar", "Silchar", "सिलचर", 24.83, 92.8], ["siliguri", "Siliguri", "सिलीगुड़ी", 26.73, 88.4], ["solapur", "Solapur", "सोलापुर", 17.66, 75.91],
  ["srinagar", "Srinagar", "श्रीनगर", 34.08, 74.8], ["surat", "Surat", "सूरत", 21.17, 72.83], ["thane", "Thane", "ठाणे", 19.22, 72.98],
  ["thiruvananthapuram", "Thiruvananthapuram", "तिरुवनंतपुरम", 8.52, 76.94], ["thrissur", "Thrissur", "त्रिशूर", 10.53, 76.21], ["tiruchirappalli", "Tiruchirappalli", "तिरुचिरापल्ली", 10.79, 78.7],
  ["tirunelveli", "Tirunelveli", "तिरुनेलवेली", 8.71, 77.76], ["tirupati", "Tirupati", "तिरुपति", 13.63, 79.42], ["udaipur", "Udaipur", "उदयपुर", 24.59, 73.71],
  ["ujjain", "Ujjain", "उज्जैन", 23.18, 75.78], ["vadodara", "Vadodara", "वडोदरा", 22.31, 73.18], ["varanasi", "Varanasi", "वाराणसी", 25.32, 82.97],
  ["vijayawada", "Vijayawada", "विजयवाड़ा", 16.51, 80.65], ["visakhapatnam", "Visakhapatnam", "विशाखापत्तनम", 17.69, 83.22], ["warangal", "Warangal", "वारंगल", 17.97, 79.59],
].map(([id, name, hi, lat, lon]) => ({ id, name, hi, lat, lon }) as City);

export const cityById = (id: string | null | undefined) => CITIES.find((c) => c.id === id) ?? null;

/** Finds a birthplace from the profile's own city name, for a sensible first choice. */
export function guessCity(name: string | null | undefined): City | null {
  if (!name) return null;
  const n = name.trim().toLowerCase();
  return CITIES.find((c) => c.name.toLowerCase() === n || c.id === n) ?? null;
}
