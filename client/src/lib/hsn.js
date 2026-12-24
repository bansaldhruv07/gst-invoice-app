// A small reference of common HSN (goods) and SAC (services) codes with the GST
// rate usually charged. It is a starting point, not tax advice: rates depend on
// the exact product, packing and conditions, and they change. Rates follow the
// GST structure in force from 22 September 2025 (0%, 5%, 18% and 40%, with 3% for
// gold and silver). Always confirm the code and rate with your accountant.
//
// [code, description, GST %, search words, note]
const ROWS = [
  // Food and farm produce
  ["0401", "Milk and cream (fresh, UHT)", 0, "doodh dudh milk"],
  ["0406", "Cheese", 5, "cheese processed", "Paneer, pre-packed and labelled, is 0%."],
  ["0405", "Butter, ghee and other milk fats", 5, "makhan ghee"],
  ["0407", "Birds' eggs, in shell", 0, "anda egg"],
  ["0201", "Meat of bovine animals, fresh or chilled", 0, "meat gosht fresh"],
  ["0302", "Fish, fresh or chilled", 0, "machhli fish"],
  ["0701", "Potatoes, fresh or chilled", 0, "aloo potato vegetables sabzi"],
  ["0702", "Tomatoes, fresh or chilled", 0, "tamatar tomato vegetables"],
  ["0703", "Onions and garlic, fresh", 0, "pyaz onion lehsun garlic"],
  ["0803", "Bananas, fresh or dried", 0, "kela banana fruit fal"],
  ["0804", "Dates, figs, mangoes, guavas", 0, "aam mango fruit"],
  ["0713", "Dried pulses (dal, chana, rajma)", 0, "dal pulses lentils chana rajma", "Pre-packed and labelled: 5%."],
  ["1001", "Wheat and meslin", 0, "gehu wheat grain", "Pre-packed and labelled: 5%."],
  ["1006", "Rice", 0, "chawal rice basmati", "Pre-packed and labelled: 5%."],
  ["1101", "Wheat flour (atta, maida)", 0, "atta maida flour", "Pre-packed and labelled: 5%."],
  ["1701", "Cane or beet sugar", 5, "chini sugar shakkar"],
  ["0902", "Tea", 5, "chai tea"],
  ["0901", "Coffee", 5, "coffee"],
  ["0910", "Spices (ginger, turmeric, masala)", 5, "masala spices haldi turmeric mirch jeera"],
  ["1507", "Soyabean oil", 5, "edible oil tel soya"],
  ["1512", "Sunflower and safflower oil", 5, "edible oil tel sunflower"],
  ["1514", "Mustard oil", 5, "edible oil sarson tel mustard"],
  ["1513", "Coconut oil", 5, "edible oil nariyal coconut"],
  ["1905", "Biscuits, pastries, cakes", 5, "biscuit cake pastry bakery", "Bread is 0%."],
  ["2106", "Namkeen, bhujia and food preparations", 5, "namkeen bhujia snacks mixture"],
  ["1902", "Pasta, noodles, macaroni", 5, "noodles maggi pasta"],
  ["2105", "Ice cream", 5, "ice cream kulfi"],
  ["1806", "Chocolates and cocoa products", 18, "chocolate cocoa"],
  ["2009", "Fruit juices", 5, "juice ras"],
  ["2201", "Drinking water, packaged", 18, "water bottle mineral", "Water in 20-litre jars is 5%."],
  ["2202", "Aerated and sweetened drinks", 40, "cold drink soda cola aerated"],
  ["2402", "Cigarettes and cigars", 40, "cigarette tobacco"],
  ["2403", "Other manufactured tobacco, gutkha", 40, "tobacco gutkha khaini zarda"],
  ["2106", "Pan masala", 40, "pan masala supari"],

  // Textiles, clothing, footwear
  ["5208", "Woven cotton fabric", 5, "kapda cloth fabric cotton"],
  ["5407", "Woven fabric of synthetic filament yarn", 5, "kapda polyester fabric"],
  ["5007", "Woven silk fabric", 5, "silk fabric saree cloth"],
  ["6109", "T-shirts, singlets and vests, knitted", 5, "tshirt t-shirt banian", "Garments priced up to ₹2,500 a piece: 5%. Above that: 18%."],
  ["6203", "Men's suits, trousers, shirts (not knitted)", 5, "trouser pant shirt kurta pajama", "Up to ₹2,500 a piece: 5%. Above: 18%."],
  ["6204", "Women's suits, dresses, skirts (not knitted)", 5, "ladies salwar kurti dress skirt", "Up to ₹2,500 a piece: 5%. Above: 18%."],
  ["6211", "Track suits and other garments", 5, "tracksuit garments clothes", "Up to ₹2,500 a piece: 5%. Above: 18%."],
  ["6302", "Bed linen, table linen, towels", 5, "bedsheet chadar towel napkin", "Up to ₹2,500 a piece: 5%. Above: 18%."],
  ["6402", "Footwear with rubber or plastic soles", 5, "chappal joota shoes slippers footwear", "Up to ₹2,500 a pair: 5%. Above: 18%."],
  ["6403", "Footwear with leather uppers", 5, "leather shoes joota footwear", "Up to ₹2,500 a pair: 5%. Above: 18%."],
  ["4202", "Trunks, suitcases, handbags", 18, "bag handbag suitcase purse luggage"],
  ["6601", "Umbrellas", 5, "chhata umbrella"],

  // Building and hardware
  ["2523", "Portland cement", 18, "cement"],
  ["7214", "Iron or steel bars and rods", 18, "saria sariya steel rod tmt bar"],
  ["7210", "Flat-rolled steel, coated or plated", 18, "steel sheet gi sheet"],
  ["7308", "Structures of iron or steel", 18, "steel structure shed"],
  ["7317", "Nails, tacks, staples of iron or steel", 18, "nail keel hardware"],
  ["7318", "Screws, bolts, nuts, washers", 18, "screw bolt nut washer hardware"],
  ["8302", "Hinges, handles, fittings for furniture", 18, "hinge handle kunda hardware fittings"],
  ["8301", "Locks, padlocks and keys", 18, "lock tala padlock"],
  ["6901", "Bricks, blocks and tiles of siliceous earth", 5, "eent brick fly ash"],
  ["6907", "Ceramic tiles and paving", 18, "tiles floor tile ceramic vitrified"],
  ["6802", "Marble, granite and worked stone", 5, "marble granite stone"],
  ["6910", "Ceramic sinks, wash basins, toilet seats", 18, "sanitary basin commode toilet"],
  ["3208", "Paints and varnishes (in non-aqueous medium)", 18, "paint rang enamel varnish"],
  ["3209", "Paints in aqueous medium (emulsion)", 18, "paint emulsion distemper"],
  ["3214", "Wall putty, glaziers' putty, mastics", 18, "putty wall putty"],
  ["3917", "Plastic tubes, pipes and hoses", 18, "pipe pvc plastic upvc"],
  ["3925", "Plastic builders' ware (tanks, doors)", 18, "water tank plastic door"],
  ["7306", "Tubes and pipes of iron or steel", 18, "steel pipe gi pipe"],
  ["8481", "Taps, cocks, valves", 18, "tap nal valve fitting"],
  ["4407", "Wood sawn lengthwise", 18, "lakdi wood timber plywood sawn"],
  ["4412", "Plywood and veneered panels", 18, "plywood ply board"],
  ["7005", "Float glass", 18, "glass sheet shisha"],
  ["8544", "Insulated wire and cable", 18, "wire cable tar electrical"],
  ["8536", "Switches, plugs, sockets, fuses", 18, "switch socket plug fuse mcb electrical"],
  ["8539", "Electric lamps, LED bulbs", 18, "bulb led lamp light tube"],
  ["9405", "Lamps and lighting fittings", 18, "light fitting chandelier lamp"],

  // Electrical and electronics
  ["8517", "Mobile phones and telephone sets", 18, "mobile phone smartphone"],
  ["8471", "Computers, laptops and data processing machines", 18, "laptop computer pc desktop"],
  ["8443", "Printers, copiers and scanners", 18, "printer photocopier scanner"],
  ["8528", "Televisions and monitors", 18, "tv television monitor led"],
  ["8415", "Air conditioners", 18, "ac air conditioner split"],
  ["8418", "Refrigerators and freezers", 18, "fridge refrigerator freezer"],
  ["8450", "Washing machines", 18, "washing machine"],
  ["8414", "Fans and air pumps", 18, "fan pankha cooler exhaust"],
  ["8516", "Electric heaters, irons, geysers, mixers", 18, "geyser heater iron press toaster oven"],
  ["8509", "Domestic appliances (mixer grinder)", 18, "mixer grinder juicer"],
  ["8507", "Electric storage batteries", 18, "battery inverter lithium"],
  ["8504", "Transformers, chargers, power banks", 18, "charger adapter power bank ups"],
  ["8525", "Cameras and CCTV", 18, "camera cctv"],
  ["8518", "Speakers, headphones, microphones", 18, "speaker headphone earphone microphone"],

  // Vehicles
  ["8703", "Motor cars", 18, "car gaadi motor", "Small cars: 18%. Larger or luxury cars: 40%."],
  ["8711", "Motorcycles and scooters", 18, "bike scooter motorcycle", "Above 350 cc: 40%."],
  ["8712", "Bicycles", 5, "cycle bicycle"],
  ["8701", "Tractors", 5, "tractor"],
  ["8704", "Trucks and goods vehicles", 18, "truck tempo lorry pickup"],
  ["8708", "Motor vehicle parts and accessories", 18, "auto spare parts gaadi"],
  ["4011", "New pneumatic tyres of rubber", 18, "tyre tire tube"],
  ["2710", "Lubricating oil and petroleum oils", 18, "engine oil lubricant grease"],

  // Health and personal care
  ["3004", "Medicines in measured doses", 5, "dawai medicine tablet capsule syrup", "Some life-saving drugs: 0%."],
  ["3005", "Bandages, dressings, cotton wool", 5, "bandage cotton dressing"],
  ["9018", "Medical and surgical instruments", 5, "thermometer syringe medical instrument"],
  ["9021", "Orthopaedic appliances, hearing aids", 5, "hearing aid orthopaedic crutch"],
  ["3401", "Soap and washing bars", 5, "sabun soap"],
  ["3305", "Hair oil and shampoo", 5, "shampoo hair oil tel"],
  ["3306", "Toothpaste and oral hygiene products", 5, "toothpaste manjan brush"],
  ["3304", "Beauty, make-up and skin-care preparations", 18, "cream powder lipstick cosmetics makeup"],
  ["3303", "Perfumes and toilet waters", 18, "perfume attar deodorant"],
  ["3402", "Detergents and washing preparations", 18, "detergent surf washing powder cleaner"],
  ["4818", "Toilet paper, tissues, napkins", 18, "tissue paper napkin toilet roll"],
  ["9619", "Sanitary pads, tampons and diapers", 0, "sanitary napkin pad diaper"],

  // Stationery, books, home
  ["4901", "Printed books, brochures", 0, "book kitab"],
  ["4902", "Newspapers and journals", 0, "newspaper akhbar magazine"],
  ["4820", "Notebooks, registers, diaries", 0, "copy notebook register diary exercise"],
  ["4802", "Uncoated paper for writing and printing", 18, "paper a4 copier paper"],
  ["9608", "Pens, ball point pens, markers", 18, "pen marker ballpoint"],
  ["9609", "Pencils, crayons, chalks", 5, "pencil crayon chalk"],
  ["9403", "Furniture (other than seats)", 18, "furniture table almirah cupboard desk bed"],
  ["9401", "Seats and chairs", 18, "chair sofa seat stool"],
  ["9404", "Mattresses and bedding", 18, "gadda mattress pillow"],
  ["7323", "Table, kitchen and household articles of steel", 5, "utensils bartan steel kitchen"],
  ["7615", "Table, kitchen articles of aluminium", 5, "utensils bartan aluminium cooker"],
  ["3924", "Plastic tableware and household articles", 18, "plastic container bottle bucket tub"],
  ["3923", "Plastic packing goods, bags and boxes", 18, "plastic bag packing carry bag box"],
  ["7013", "Glassware for table and kitchen", 18, "glass glassware kaanch bartan"],
  ["6911", "Ceramic tableware and kitchenware", 18, "crockery cup plate ceramic"],
  ["3406", "Candles and tapers", 5, "candle mombatti"],
  ["9503", "Toys and games", 5, "khilona toy game doll"],
  ["9506", "Sports and gymnastic goods", 5, "cricket bat ball sports gym fitness"],
  ["8452", "Sewing machines", 5, "silai machine sewing"],

  // Farm, chemicals, metals
  ["3105", "Fertilisers (mixed or compound)", 5, "khad fertiliser urea dap npk"],
  ["3808", "Insecticides, pesticides, weedicides", 5, "keetnashak pesticide insecticide spray"],
  ["1209", "Seeds for sowing", 0, "beej seed"],
  ["8432", "Agricultural and horticultural machinery", 5, "farm machine plough sprayer"],
  ["2711", "Liquefied petroleum gas (LPG)", 5, "gas cylinder lpg"],
  ["7108", "Gold, unwrought or semi-manufactured", 3, "sona gold bullion"],
  ["7106", "Silver, unwrought or semi-manufactured", 3, "chandi silver"],
  ["7113", "Articles of jewellery", 3, "jewellery gehne ornament", "Making charges: 5% (SAC 9988)."],

  // Services (SAC)
  ["9954", "Construction services", 18, "construction building contractor civil", "Affordable housing and some works: lower rates apply."],
  ["9983", "Other professional, technical and business services", 18, "consulting professional services"],
  ["998311", "Management consulting services", 18, "consultant management advice"],
  ["998313", "IT consulting and support", 18, "it support software consulting"],
  ["998314", "IT design and software development", 18, "software development website app design"],
  ["998315", "Hosting and IT infrastructure", 18, "hosting server cloud domain"],
  ["998361", "Advertising services", 18, "advertising marketing ads promotion"],
  ["998221", "Accounting and bookkeeping services", 18, "accounting bookkeeping ca audit tax filing"],
  ["998212", "Legal services", 18, "advocate lawyer legal vakil"],
  ["998391", "Specialty design services (graphic, interior)", 18, "design graphic interior fashion"],
  ["998399", "Other professional services", 18, "services professional"],
  ["9985", "Support services (manpower, security, cleaning)", 18, "manpower security guard cleaning housekeeping staffing"],
  ["998513", "Staff and labour supply services", 18, "manpower labour supply recruitment"],
  ["998521", "Security and detective services", 18, "security guard"],
  ["998533", "Packaging services", 18, "packing packaging"],
  ["9987", "Maintenance and repair services", 18, "repair maintenance amc service"],
  ["998719", "Repair of machinery and equipment", 18, "machine repair servicing"],
  ["998713", "Repair of computers and electronics", 18, "computer repair mobile repair laptop service"],
  ["998714", "Repair of motor vehicles", 18, "garage car repair bike service workshop"],
  ["9988", "Manufacturing services on others' inputs (job work)", 18, "job work labour charges manufacturing", "Textile and some other job work: 5%."],
  ["998822", "Textile job work", 5, "stitching tailoring dyeing jobwork embroidery"],
  ["9963", "Accommodation, food and beverage services", 5, "hotel restaurant food catering", "Restaurants without input credit: 5%. Hotel rooms up to ₹7,500 a night: 5%, above: 18%."],
  ["996331", "Restaurant and takeaway services", 5, "restaurant dhaba takeaway food canteen"],
  ["996334", "Outdoor catering", 5, "catering caterer event food"],
  ["996311", "Room or unit accommodation (hotel, lodge)", 5, "hotel room lodge stay", "Up to ₹7,500 a night: 5%. Above: 18%."],
  ["9965", "Goods transport services", 5, "transport truck freight goods carrier", "Goods transport agency: 5% without input credit, or 18% with it."],
  ["996511", "Road transport of goods by goods transport agency", 5, "gta transport lorry freight"],
  ["9964", "Passenger transport services", 5, "taxi bus travel cab", "Cab and bus (non-AC): 5%; AC buses and cabs may differ."],
  ["9967", "Cargo handling, warehousing and storage", 18, "godown warehouse storage loading unloading"],
  ["9968", "Postal and courier services", 18, "courier post parcel delivery"],
  ["9971", "Financial and related services", 18, "finance loan processing bank charges"],
  ["9972", "Real estate services", 18, "property rent realty broker"],
  ["997212", "Renting of commercial property", 18, "rent shop office kiraya commercial"],
  ["997211", "Renting of residential property", 0, "rent house flat kiraya residential", "18% when rented to a registered business."],
  ["9973", "Leasing and rental services without operator", 18, "rental lease hire equipment machine"],
  ["9961", "Wholesale trade services", 18, "wholesale trading commission"],
  ["9962", "Retail trade services", 18, "retail commission agent"],
  ["9992", "Education services", 0, "school college tuition coaching education", "Coaching centres and private training: 18%."],
  ["999293", "Commercial training and coaching", 18, "coaching training institute classes"],
  ["9993", "Human health and social care services", 0, "doctor clinic hospital health", "Cosmetic and some other services: 18%."],
  ["9996", "Recreation, cultural and sporting services", 18, "cinema gym club event entertainment", "Cinema tickets up to ₹100: 5%."],
  ["999711", "Washing, cleaning and dyeing services", 18, "laundry dry cleaning washing"],
  ["999721", "Hairdressing and beauty treatment services", 5, "salon parlour beauty haircut spa", "5% without input credit."],
  ["9997", "Other services", 18, "other services misc"],
  ["998431", "Telecom and data services", 18, "internet broadband telecom recharge"],
  ["998596", "Event management services", 18, "event wedding planner management"],
  ["998597", "Photography and videography", 18, "photo video photographer studio"],
  ["996601", "Travel agency and tour operator services", 5, "travel tour package agent ticket"],
];

export const HSN_LIST = ROWS.map(([code, name, rate, words = "", note = ""]) => ({
  code,
  name,
  rate,
  words,
  note,
  kind: code.startsWith("99") ? "service" : "goods",
}));

const clean = (text) => String(text).toLowerCase().replace(/[^a-z0-9₹ ]+/g, " ").trim();

// Matches by code (any start of it) or when every typed word starts a word in the name or search words
export function searchHsn(query, kind = "all", limit = 40) {
  const q = clean(query);
  const pool = kind === "all" ? HSN_LIST : HSN_LIST.filter((row) => row.kind === kind);
  if (!q) return pool.slice(0, limit);

  const digits = q.replace(/\s/g, "");
  if (/^\d+$/.test(digits)) {
    return pool.filter((row) => row.code.startsWith(digits)).slice(0, limit);
  }

  const parts = q.split(/\s+/);
  const scored = [];
  for (const row of pool) {
    const name = clean(row.name);
    const haystack = `${name} ${clean(row.words)}`;
    const words = haystack.split(/\s+/);
    if (!parts.every((p) => words.some((w) => w.startsWith(p)))) continue;
    const score = (name.startsWith(parts[0]) ? 0 : name.includes(` ${parts[0]}`) ? 1 : 2) + (row.kind === "goods" ? 0 : 0.1);
    scored.push([score, row]);
  }
  return scored.sort((a, b) => a[0] - b[0]).slice(0, limit).map(([, row]) => row);
}
