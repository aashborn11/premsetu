/** Birth places for the kundali: the main towns of India with latitude and longitude. All use Indian time (UTC+5:30). */
export type City = { id: string; name: string; hi: string; lat: number; lon: number };

export const CITIES: City[] = [
  ["agra", "Agra", "आगरा", 27.18, 78.01], ["ahmedabad", "Ahmedabad", "अहमदाबाद", 23.03, 72.58], ["ajmer", "Ajmer", "अजमेर", 26.45, 74.64],
  ["aligarh", "Aligarh", "अलीगढ़", 27.88, 78.08], ["allahabad", "Prayagraj", "प्रयागराज", 25.44, 81.85], ["amritsar", "Amritsar", "अमृतसर", 31.63, 74.87],
  ["aurangabad", "Chhatrapati Sambhajinagar", "छत्रपति संभाजीनगर", 19.88, 75.34], ["ayodhya", "Ayodhya", "अयोध्या", 26.8, 82.2],
  ["bareilly", "Bareilly", "बरेली", 28.37, 79.43], ["bengaluru", "Bengaluru", "बेंगलुरु", 12.97, 77.59], ["bhopal", "Bhopal", "भोपाल", 23.26, 77.41],
  ["bhubaneswar", "Bhubaneswar", "भुवनेश्वर", 20.3, 85.82], ["bikaner", "Bikaner", "बीकानेर", 28.02, 73.31], ["chandigarh", "Chandigarh", "चंडीगढ़", 30.73, 76.78],
  ["chennai", "Chennai", "चेन्नई", 13.08, 80.27], ["coimbatore", "Coimbatore", "कोयंबटूर", 11.02, 76.96], ["cuttack", "Cuttack", "कटक", 20.46, 85.88],
  ["dehradun", "Dehradun", "देहरादून", 30.32, 78.03], ["delhi", "Delhi", "दिल्ली", 28.61, 77.21], ["dhanbad", "Dhanbad", "धनबाद", 23.8, 86.43],
  ["faridabad", "Faridabad", "फ़रीदाबाद", 28.41, 77.32], ["ghaziabad", "Ghaziabad", "ग़ाज़ियाबाद", 28.67, 77.45], ["gorakhpur", "Gorakhpur", "गोरखपुर", 26.76, 83.37],
  ["gurugram", "Gurugram", "गुरुग्राम", 28.46, 77.03], ["guwahati", "Guwahati", "गुवाहाटी", 26.14, 91.74], ["gwalior", "Gwalior", "ग्वालियर", 26.22, 78.18],
  ["haridwar", "Haridwar", "हरिद्वार", 29.95, 78.16], ["hisar", "Hisar", "हिसार", 29.15, 75.72], ["hubli", "Hubballi", "हुबली", 15.36, 75.12],
  ["hyderabad", "Hyderabad", "हैदराबाद", 17.39, 78.49], ["indore", "Indore", "इंदौर", 22.72, 75.86], ["jabalpur", "Jabalpur", "जबलपुर", 23.18, 79.95],
  ["jaipur", "Jaipur", "जयपुर", 26.91, 75.79], ["jalandhar", "Jalandhar", "जालंधर", 31.33, 75.58], ["jammu", "Jammu", "जम्मू", 32.73, 74.86],
  ["jamshedpur", "Jamshedpur", "जमशेदपुर", 22.8, 86.2], ["jhansi", "Jhansi", "झाँसी", 25.45, 78.57], ["jodhpur", "Jodhpur", "जोधपुर", 26.24, 73.02],
  ["kanpur", "Kanpur", "कानपुर", 26.45, 80.33], ["kochi", "Kochi", "कोच्चि", 9.93, 76.27], ["kolkata", "Kolkata", "कोलकाता", 22.57, 88.36],
  ["kota", "Kota", "कोटा", 25.18, 75.83], ["kozhikode", "Kozhikode", "कोझिकोड", 11.26, 75.78], ["lucknow", "Lucknow", "लखनऊ", 26.85, 80.95],
  ["ludhiana", "Ludhiana", "लुधियाना", 30.9, 75.86], ["madurai", "Madurai", "मदुरै", 9.93, 78.12], ["mangaluru", "Mangaluru", "मंगलुरु", 12.91, 74.86],
  ["mathura", "Mathura", "मथुरा", 27.49, 77.67], ["meerut", "Meerut", "मेरठ", 28.98, 77.71], ["moradabad", "Moradabad", "मुरादाबाद", 28.84, 78.77],
  ["mumbai", "Mumbai", "मुंबई", 19.08, 72.88], ["muzaffarnagar", "Muzaffarnagar", "मुज़फ़्फ़रनगर", 29.47, 77.7], ["mysuru", "Mysuru", "मैसूरु", 12.3, 76.64],
  ["nagpur", "Nagpur", "नागपुर", 21.15, 79.09], ["nashik", "Nashik", "नासिक", 20.0, 73.79], ["noida", "Noida", "नोएडा", 28.54, 77.39],
  ["panipat", "Panipat", "पानीपत", 29.39, 76.97], ["patiala", "Patiala", "पटियाला", 30.34, 76.39], ["patna", "Patna", "पटना", 25.59, 85.14],
  ["pune", "Pune", "पुणे", 18.52, 73.86], ["raipur", "Raipur", "रायपुर", 21.25, 81.63], ["rajkot", "Rajkot", "राजकोट", 22.3, 70.8],
  ["ranchi", "Ranchi", "राँची", 23.34, 85.31], ["rishikesh", "Rishikesh", "ऋषिकेश", 30.09, 78.27], ["rohtak", "Rohtak", "रोहतक", 28.9, 76.61],
  ["saharanpur", "Saharanpur", "सहारनपुर", 29.96, 77.55], ["shimla", "Shimla", "शिमला", 31.1, 77.17], ["siliguri", "Siliguri", "सिलीगुड़ी", 26.73, 88.4],
  ["srinagar", "Srinagar", "श्रीनगर", 34.08, 74.8], ["surat", "Surat", "सूरत", 21.17, 72.83], ["thane", "Thane", "ठाणे", 19.22, 72.98],
  ["thiruvananthapuram", "Thiruvananthapuram", "तिरुवनंतपुरम", 8.52, 76.94], ["udaipur", "Udaipur", "उदयपुर", 24.59, 73.71], ["ujjain", "Ujjain", "उज्जैन", 23.18, 75.78],
  ["vadodara", "Vadodara", "वडोदरा", 22.31, 73.18], ["varanasi", "Varanasi", "वाराणसी", 25.32, 82.97], ["vijayawada", "Vijayawada", "विजयवाड़ा", 16.51, 80.65],
  ["visakhapatnam", "Visakhapatnam", "विशाखापत्तनम", 17.69, 83.22],
].map(([id, name, hi, lat, lon]) => ({ id, name, hi, lat, lon }) as City);

export const cityById = (id: string | null | undefined) => CITIES.find((c) => c.id === id) ?? null;

/** Finds a birthplace from the profile's own city name, for a sensible first choice. */
export function guessCity(name: string | null | undefined): City | null {
  if (!name) return null;
  const n = name.trim().toLowerCase();
  return CITIES.find((c) => c.name.toLowerCase() === n || c.id === n) ?? null;
}
