/**
 * Realistic bilingual (ES/EN) initial catalog inspired by La Font Ecolodge (Buenavista, Quindío)
 * Everything here is 100% editable from the Admin Panel.
 */
export function seedInitialData({ queryOne, execute }) {
  const existingSetting = queryOne('SELECT key FROM site_settings WHERE key = ?', ['whatsapp_number']);
  if (!existingSetting) {
    const defaultSettings = {
      brand_name: 'La Font Ecolodge',
      tagline_es: 'Santuario de Lujo en las Montañas del Quindío',
      tagline_en: 'Luxury Mountain Sanctuary in Quindío, Colombia',
      whatsapp_number: '573000000000',
      whatsapp_greeting_es:
        'Hola equipo de La Font Ecolodge 🌿, acabo de generar una solicitud de reserva desde su página web y deseo coordinar el pago para confirmarla:',
      whatsapp_greeting_en:
        'Hello La Font Ecolodge team 🌿, I just created a reservation request on your website and would like to coordinate payment to confirm it:',
      contact_email: 'reservas@lafontecolodge.com',
      contact_phone: '+57 300 000 0000',
      address_es: 'Vereda Las Gurrías Km 2.8, Buenavista, Quindío, Colombia',
      address_en: 'Vereda Las Gurrías Km 2.8, Buenavista, Quindío, Colombia',
      instagram_url: '',
      facebook_url: '',
      tiktok_url: '',
      youtube_url: '',
      tripadvisor_url: '',
      booking_url: 'https://www.booking.com/hotel/co/la-font-ecolodge.es.html',
      check_in_time: '15:00',
      check_out_time: '12:00',
      currency: 'COP',
      usd_exchange_rate: '4100',
      booking_score: '9.9',
      google_score: '5.0',
      booking_reviews_count: '118',
      google_reviews_count: '300',
      map_lat: '4.3737728',
      map_lng: '-75.7306276',
      ical_auto_sync_enabled: 'false',
    };

    for (const [key, value] of Object.entries(defaultSettings)) {
      execute(
        'INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)',
        [key, String(value)],
        false
      );
    }
  }

  const existingCabin = queryOne('SELECT id FROM cabins LIMIT 1');
  if (!existingCabin) {
    const initialCabins = [
      {
        slug: 'suite-deluxe-panoramica',
        name_es: 'Suite Deluxe Panorámica',
        name_en: 'Panoramic Deluxe Suite',
        subtitle_es: 'Arquitectura en cristal y madera frente a los atardeceres del Quindío',
        subtitle_en: 'Glass and warm timber architecture facing Quindío sunsets',
        description_es:
          'Nuestra insignia de 65 m² combina lujo silencioso y aislamiento acústico con ventanales de piso a techo hacia las montañas cafeteras. Cuenta con cama King extragrande vestida en lino orgánico, aire acondicionado, minibar curado, estación de café de origen y balcón privado para contemplar el amanecer entre la neblina.',
        description_en:
          'Our signature 65 m² suite blends quiet luxury and acoustic privacy with floor-to-ceiling windows framing the Colombian coffee mountains. Features an extra-large King bed in organic linen, climate control, curated minibar, specialty origin coffee bar, and a private sunrise balcony.',
        price_per_night: 680000,
        max_guests: 2,
        size_sqm: 65,
        bed_type_es: '1 Cama King Extragrande',
        bed_type_en: '1 Extra-Large King Bed',
        view_es: 'Vista 180° a las montañas y atardecer',
        view_en: '180° Mountain & Sunset View',
        amenities: [
          { es: 'Desayuno artesanal incluido', en: 'Artisanal breakfast included' },
          { es: 'Balcón privado panorámico', en: 'Private panoramic balcony' },
          { es: 'Aire acondicionado', en: 'Air conditioning' },
          { es: 'Estación de café de origen', en: 'Origin coffee station' },
          { es: 'Wi-Fi de alta velocidad', en: 'High-speed Wi-Fi' },
          { es: 'Batas de baño y amenities premium', en: 'Plush bathrobes & luxury amenities' },
          { es: 'Nevera / Minibar', en: 'Minibar / Fridge' },
          { es: 'Parqueadero privado gratuito', en: 'Free private parking' },
        ],
        images: [],
        featured: 1,
        sort_order: 1,
      },
      {
        slug: 'cabana-bosque-hidromasaje',
        name_es: 'Cabaña Bosque & Hidromasaje',
        name_en: 'Forest & Hydromassage Cabin',
        subtitle_es: 'Jacuzzi privado climatizado al aire libre rodeado de bosque de niebla',
        subtitle_en: 'Private heated outdoor hydro-massage jacuzzi surrounded by cloud forest',
        description_es:
          'Diseñada para escapadas románticas inolvidables. Disfruta de tu propia terraza de madera con bañera de hidromasaje climatizada bajo las estrellas, rodeada de helechos y el sonido natural del valle. Interior cálido de 72 m² con ducha lluvia panorámica, lencería de alta gama y privacidad absoluta.',
        description_en:
          'Crafted for unforgettable romantic getaways. Enjoy your private timber deck with a heated outdoor hydro-massage jacuzzi beneath the stars, framed by lush ferns and mountain breezes. Warm 72 m² interior with panoramic rain shower, fine linens, and total seclusion.',
        price_per_night: 820000,
        max_guests: 2,
        size_sqm: 72,
        bed_type_es: '1 Cama King Extragrande',
        bed_type_en: '1 Extra-Large King Bed',
        view_es: 'Vista al bosque de niebla y cordillera',
        view_en: 'Cloud Forest & Cordillera View',
        amenities: [
          { es: 'Jacuzzi privado climatizado', en: 'Private heated jacuzzi' },
          { es: 'Desayuno en la cabaña incluido', en: 'In-cabin breakfast included' },
          { es: 'Terraza solárium privada', en: 'Private sun terrace' },
          { es: 'Aire acondicionado', en: 'Air conditioning' },
          { es: 'Estación de café y té', en: 'Coffee & tea bar' },
          { es: 'Wi-Fi gratuito', en: 'Complimentary Wi-Fi' },
          { es: 'Ducha lluvia con vista natural', en: 'Scenic rain shower' },
          { es: 'Batas, pantuflas y secador', en: 'Robes, slippers & hairdryer' },
        ],
        images: [],
        featured: 1,
        sort_order: 2,
      },
      {
        slug: 'villa-mirador-del-quindio',
        name_es: 'Villa Mirador del Quindío',
        name_en: 'Quindío Overlook Villa',
        subtitle_es: 'Refugio de autor con malla catamarán, hidromasaje y sala privada',
        subtitle_en: 'Signature retreat with catamaran relaxation net, jacuzzi & private lounge',
        description_es:
          'Nuestra villa más amplia (92 m²), pensada para quienes buscan desconexión superior con espacio para hasta 4 huéspedes. Integra sala de estar exterior, malla catamarán suspendida sobre el paisaje cafetero, hidromasaje privado, ventanales acústicos y servicio de conserjería personalizada.',
        description_en:
          'Our most expansive 92 m² sanctuary, ideal for travelers seeking elevated privacy for up to 4 guests. Features an open-air lounge, suspended catamaran net over the coffee valley, private hydro-massage tub, soundproof glass, and bespoke concierge service.',
        price_per_night: 1050000,
        max_guests: 4,
        size_sqm: 92,
        bed_type_es: '1 Cama King + 1 Sofá Cama Queen',
        bed_type_en: '1 King Bed + 1 Queen Sofa Bed',
        view_es: 'Vista panorámica 270° al valle cafetero',
        view_en: '270° Coffee Valley Panoramic View',
        amenities: [
          { es: 'Malla catamarán panorámica', en: 'Panoramic catamaran net' },
          { es: 'Jacuzzi privado al aire libre', en: 'Private outdoor jacuzzi' },
          { es: 'Desayuno americano y local incluido', en: 'American & local breakfast included' },
          { es: 'Sala de estar y terraza privada', en: 'Private lounge & terrace' },
          { es: 'Aire acondicionado', en: 'Air conditioning' },
          { es: 'Minibar gourmet', en: 'Gourmet minibar' },
          { es: 'Wi-Fi de alta velocidad', en: 'High-speed Wi-Fi' },
          { es: 'Check-in privado exclusivo', en: 'Private exclusive check-in' },
        ],
        images: [],
        featured: 1,
        sort_order: 3,
      },
    ];

    for (const c of initialCabins) {
      execute(
        `INSERT INTO cabins (
          slug, name_es, name_en, subtitle_es, subtitle_en, description_es, description_en,
          price_per_night, max_guests, size_sqm, bed_type_es, bed_type_en, view_es, view_en,
          amenities_json, images_json, featured, is_active, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
        [
          c.slug,
          c.name_es,
          c.name_en,
          c.subtitle_es,
          c.subtitle_en,
          c.description_es,
          c.description_en,
          c.price_per_night,
          c.max_guests,
          c.size_sqm,
          c.bed_type_es,
          c.bed_type_en,
          c.view_es,
          c.view_en,
          JSON.stringify(c.amenities),
          JSON.stringify(c.images),
          c.featured,
          c.sort_order,
        ],
        false
      );
    }

    // Seed a couple of future sample blocked dates so the interactive calendar demonstrates booked states cleanly
    const today = new Date();
    const addDays = (days) => {
      const d = new Date(today);
      d.setDate(d.getDate() + days);
      return d.toISOString().slice(0, 10);
    };
    execute(
      'INSERT OR IGNORE INTO blocked_dates (cabin_id, date, source, reason) VALUES (1, ?, ?, ?)',
      [addDays(5), 'manual', 'Reserva confirmada (ejemplo)'],
      false
    );
    execute(
      'INSERT OR IGNORE INTO blocked_dates (cabin_id, date, source, reason) VALUES (1, ?, ?, ?)',
      [addDays(6), 'manual', 'Reserva confirmada (ejemplo)'],
      false
    );
    execute(
      'INSERT OR IGNORE INTO blocked_dates (cabin_id, date, source, reason) VALUES (2, ?, ?, ?)',
      [addDays(8), 'manual', 'Mantenimiento jacuzzi'],
      false
    );
  }

  // Seed CMS Sections
  const existingHero = queryOne('SELECT section_key FROM cms_sections WHERE section_key = ?', ['hero']);
  if (!existingHero) {
    const sections = {
      hero: {
        eyebrow_es: 'BUENAVISTA, QUINDÍO · EJE CAFETERO',
        eyebrow_en: 'BUENAVISTA, QUINDÍO · COLOMBIAN COFFEE AXIS',
        title_es: 'Donde la montaña abraza el silencio y el lujo natural',
        title_en: 'Where the mountains embrace silence and natural luxury',
        subtitle_es:
          'Un ecolodge boutique concebido para desconectar entre atardeceres cafeteros, arquitectura orgánica y hospitalidad hecha a medida.',
        subtitle_en:
          'A boutique ecolodge crafted to disconnect among coffee-mountain sunsets, organic architecture, and bespoke hospitality.',
        image_url: '',
        video_url: '/videos/hero-demo.mp4',
        video_mobile_url: '',
        video_overlay: 'medium',
        show_editorial_text: true,
        cta_primary_es: 'Explorar Cabañas',
        cta_primary_en: 'Explore Cabins',
        cta_secondary_es: 'Consultar Disponibilidad',
        cta_secondary_en: 'Check Availability',
      },
      philosophy: {
        eyebrow_es: 'NUESTRA ESENCIA',
        eyebrow_en: 'OUR ESSENCE',
        title_es: 'Lujo sostenible suspendido sobre el Paisaje Cultural Cafetero',
        title_en: 'Sustainable luxury suspended above the Coffee Cultural Landscape',
        body_es:
          'Ubicado a pocos minutos del encantador municipio de Buenavista en el Quindío, La Font Ecolodge nace como un refugio íntimo de pocas suites rodeadas de jardines nativos, cafetales y aire puro de montaña. Aquí el tiempo fluye al ritmo de la neblina matutina, el aroma a café recién molido y la calidez de una atención verdaderamente personal.',
        body_en:
          'Nestled minutes from the charming mountain town of Buenavista in Quindío, La Font Ecolodge was created as an intimate retreat of just a few luxury suites surrounded by native gardens, coffee slopes, and crisp Andean air. Here time slows to the rhythm of morning mist, freshly ground specialty coffee, and heartfelt personal hospitality.',
        image_url: '',
        highlights: [
          { value: '1.477 msnm', label_es: 'Altitud en Buenavista', label_en: 'Buenavista Altitude' },
          { value: '20 km', label_es: 'Aeropuerto El Edén', label_en: 'El Edén Int. Airport' },
        ],
      },
      cabins: {
        eyebrow_es: 'ALOJAMIENTOS DE AUTOR',
        eyebrow_en: 'SIGNATURE ACCOMMODATIONS',
        title_es: 'Refugios diseñados para el descanso profundo',
        title_en: 'Sanctuaries crafted for deep rest',
        subtitle_es:
          'Cada cabaña combina privacidad absoluta, ventanales panorámicos y desayuno artesanal incluido. Consulta disponibilidad en tiempo real y reserva directo.',
        subtitle_en:
          'Every cabin blends total privacy, panoramic mountain glass, and complimentary artisanal breakfast. Check real-time availability and book direct.',
      },
      gastronomy: {
        eyebrow_es: 'GASTRONOMÍA DE ORIGEN',
        eyebrow_en: 'ORIGIN GASTRONOMY',
        title_es: 'Sabores artesanales del Quindío frente al horizonte',
        title_en: 'Artisanal flavors of Quindío facing the horizon',
        description_es:
          'Cada mañana despierta con nuestro reconocido desayuno americano y campesino incluido — preparado con frutas frescas de la región, quesos artesanales, pan recién horneado y café especial de altura servido en tu balcón o en nuestra terraza mirador.',
        description_en:
          'Wake every morning to our celebrated American and local breakfast included — crafted with fresh regional fruits, artisanal cheeses, warm baked bread, and high-altitude specialty coffee served on your private balcony or panoramic terrace.',
        image_url: '',
        items: [
          {
            id: 'g1',
            name_es: 'Desayuno La Font (Incluido)',
            name_en: 'La Font Signature Breakfast (Included)',
            desc_es:
              'Frutas tropicales de estación, huevos al gusto, arepa artesanal con queso cuajada, pan de masa madre, jugos naturales y café especial del Quindío.',
            desc_en:
              'Seasonal tropical fruits, eggs made to order, artisanal arepa with fresh curd cheese, sourdough bread, fresh juices, and Quindío specialty coffee.',
            tag_es: 'Incluido en tu estadía',
            tag_en: 'Included in your stay',
          },
          {
            id: 'g2',
            name_es: 'Cena Romántica Bajo las Estrellas',
            name_en: 'Candlelit Romantic Dinner Under the Stars',
            desc_es:
              'Menú degustación de 3 tiempos con ingredientes locales, montaje con velas, flores frescas y copa de vino en terraza privada.',
            desc_en:
              '3-course tasting menu crafted with local ingredients, candlelit floral setting, and wine pairing on a private deck.',
            tag_es: 'Reserva anticipada',
            tag_en: 'Advance booking',
          },
          {
            id: 'g3',
            name_es: 'Tarde de Café Especial & Picada',
            name_en: 'Specialty Coffee Ritual & Grazing Board',
            desc_es:
              'Métodos filtrados de micro-lotes de Buenavista acompañados de tabla de quesos madurados, miel orgánica y frutas deshidratadas.',
            desc_en:
              'Pour-over single-origin micro-lots from Buenavista paired with artisan cheeses, organic honey, and dried fruits.',
            tag_es: 'Snack-bar & Terraza',
            tag_en: 'Snack-bar & Terrace',
          },
        ],
      },
      experiences: {
        eyebrow_es: 'BIENESTAR & EXPERIENCIAS',
        eyebrow_en: 'WELLNESS & EXPERIENCES',
        title_es: 'Rituales de descanso y aventura en el corazón cafetero',
        title_en: 'Restorative rituals and adventure in the coffee heartland',
        description_es:
          'Complementa tu estadía con experiencias privadas dentro del ecolodge o recorridos curados por los paisajes más emblemáticos del Quindío.',
        description_en:
          'Enrich your stay with private wellness rituals inside the ecolodge or curated excursions across Quindío’s most iconic landscapes.',
        items: [
          {
            id: 'exp-spa',
            name_es: 'Ritual de Masaje & Bienestar en Pareja',
            name_en: 'Couples Mountain Massage & Wellness Ritual',
            desc_es:
              'Masaje relajante con aceites botánicos cálidos en pabellón al aire libre con vista al bosque y aromaterapia natural.',
            desc_en:
              'Restorative full-body massage with warm botanical oils in an open-air forest pavilion with natural aromatherapy.',
            price: 240000,
            duration_es: '60 min · Pareja',
            duration_en: '60 min · Couples',
            image_url: '',
            addable_to_booking: true,
          },
          {
            id: 'exp-dinner',
            name_es: 'Cena Romántica & Decoración Especial',
            name_en: 'Romantic Dinner & Celebration Decor',
            desc_es:
              'Velada privada de 3 tiempos con decoración de pétalos, velas y botella de vino para aniversarios o fechas memorables.',
            desc_en:
              'Private 3-course candlelit dinner with floral petal styling and a bottle of wine for anniversaries or special occasions.',
            price: 290000,
            duration_es: 'Experiencia nocturna',
            duration_en: 'Evening experience',
            image_url: '',
            addable_to_booking: true,
          },
          {
            id: 'exp-coffee',
            name_es: 'Experiencia Cafetera de Origen en Buenavista',
            name_en: 'Buenavista Origin Specialty Coffee Tour',
            desc_es:
              'Recorrido guiado por fincas cafeteras de altura vecinas: del grano a la taza con cata sensorial profesional.',
            desc_en:
              'Guided journey through neighboring high-altitude coffee estates: seed-to-cup sensory cupping experience.',
            price: 160000,
            duration_es: '3 horas · 2 personas',
            duration_en: '3 hours · 2 guests',
            image_url: '',
            addable_to_booking: true,
          },
          {
            id: 'exp-transfer',
            name_es: 'Traslado Privado Aeropuerto El Edén',
            name_en: 'Private Transfer from El Edén Airport',
            desc_es:
              'Transporte puerta a puerta en vehículo confortable con conductor local desde Armenia (20 km) directo a La Font.',
            desc_en:
              'Door-to-door private chauffeured transfer from Armenia El Edén Airport (20 km) straight to La Font Ecolodge.',
            price: 140000,
            duration_es: 'Trayecto privado',
            duration_en: 'Private transfer',
            image_url: '',
            video_url: '',
            addable_to_booking: true,
            coming_soon: false,
          },
          {
            id: 'exp-barismo',
            name_es: 'Taller de Barismo & Café Especial',
            name_en: 'Specialty Coffee & Barista Workshop',
            desc_es:
              'Inmersión sensorial guiada en métodos de extracción artesanal, arte latte y perfiles de tueste con granos de altura del Quindío.',
            desc_en:
              'Guided sensory immersion in artisanal pour-over methods, latte art, and roast profiles using high-altitude Quindío beans.',
            price: 0,
            duration_es: 'Experiencia de autor',
            duration_en: 'Signature experience',
            image_url: '',
            video_url: '',
            addable_to_booking: false,
            coming_soon: true,
          },
        ],
      },
      gallery: {
        eyebrow_es: 'GALERÍA',
        eyebrow_en: 'GALLERY',
        title_es: 'Postales de tranquilidad en Buenavista',
        title_en: 'Postcards of stillness in Buenavista',
        description_es:
          'Cada rincón de La Font Ecolodge guarda instantes inolvidables entre paisajes cafeteros, atardeceres dorados y momentos de descanso auténtico.',
        description_en:
          'Every corner of La Font Ecolodge holds unforgettable instants among coffee-mountain landscapes, golden sunsets, and authentic rest.',
        images: [],
      },
      reviews: {
        eyebrow_es: 'TESTIMONIOS VERIFICADOS',
        eyebrow_en: 'VERIFIED GUEST STORIES',
        title_es: 'Lo que dicen quienes ya descansaron en La Font',
        title_en: 'Words from guests who unwound at La Font',
        items: [
          {
            id: 'rev-1',
            author: 'Camila & Andrés M.',
            origin: 'Bogotá, Colombia',
            rating: 10,
            date: '2026-10',
            text_es:
              'Un paraíso escondido en Buenavista. La vista desde la suite al amanecer es indescriptible, la limpieza impecable y el desayuno en el balcón con café de la zona superó todas nuestras expectativas.',
            text_en:
              'A hidden paradise in Buenavista. The sunrise view from our suite is beyond words, spotless cleanliness, and breakfast on the balcony with local coffee exceeded every expectation.',
          },
          {
            id: 'rev-2',
            author: 'Sophie Laurent',
            origin: 'Lyon, France',
            rating: 9.8,
            date: '2026-09',
            text_es:
              'La tranquilidad absoluta, el jacuzzi mirando las montañas y la atención cálida de los anfitriones hicieron de nuestra estadía el mejor momento de nuestro viaje por Colombia.',
            text_en:
              'Absolute serenity, the mountain-facing jacuzzi, and the heartfelt attention from our hosts made this the highlight of our entire trip through Colombia.',
          },
          {
            id: 'rev-3',
            author: 'Sebastián Restrepo',
            origin: 'Medellín, Colombia',
            rating: 9.6,
            date: '2026-11',
            text_es:
              'Arquitectura de lujo en total armonía con la naturaleza. Perfecto para desconectar en pareja, muy cerca de miradores hermosos y con un servicio 10/10 desde la reserva.',
            text_en:
              'Luxury architecture in complete harmony with nature. Perfect for a couples retreat, close to breathtaking viewpoints and 10/10 hospitality from booking to checkout.',
          },
        ],
      },
      policies: {
        eyebrow_es: 'INFORMACIÓN PRÁCTICA',
        eyebrow_en: 'PRACTICAL INFORMATION',
        title_es: 'Ubicación & Políticas de Estadía',
        title_en: 'Location & Stay Policies',
        distances: [
          { place_es: 'Centro de Buenavista', place_en: 'Buenavista Town Center', distance: '1.8 km (5 min)' },
          { place_es: 'Aeropuerto Internacional El Edén (Armenia)', place_en: 'El Edén Int. Airport (Armenia)', distance: '20 km (45 min)' },
          { place_es: 'Parque Nacional del Café', place_en: 'National Coffee Park', distance: '37 km (55 min)' },
          { place_es: 'PANACA', place_en: 'PANACA Agro-Culture Park', distance: '49 km (1h 15m)' },
        ],
        rules: [
          {
            title_es: 'Check-in / Check-out',
            title_en: 'Check-in / Check-out',
            body_es: 'Check-in privado desde las 3:00 PM · Check-out hasta las 12:00 PM. Contamos con recepción personalizada.',
            body_en: 'Private check-in from 3:00 PM · Check-out until 12:00 PM with personalized host welcome.',
          },
          {
            title_es: 'Confirmación y Pagos vía WhatsApp',
            title_en: 'Confirmation & Payment via WhatsApp',
            body_es: 'Al completar tu solicitud de reserva en línea serás redirigido a nuestro WhatsApp oficial para validar disponibilidad final y realizar el pago por transferencia, link seguro o datáfono.',
            body_en: 'Upon submitting your online booking request you will be directed to our official WhatsApp concierge to confirm final availability and complete payment via bank transfer or secure payment link.',
          },
          {
            type: 'pets',
            title_es: 'Política para huéspedes con mascotas',
            title_en: 'Pet-Friendly Stay Policy',
            body_es:
              'En La Font Ecolodge amamos a los animales y entendemos que son parte de la familia. Para garantizar una convivencia armónica con la naturaleza, otros huéspedes y nuestras instalaciones, te invitamos a tener en cuenta las siguientes condiciones:\n\n1. Cantidad permitida: Se permite el ingreso de máximo dos (2) mascotas por cabaña.\n2. Estado de salud: Las mascotas deben encontrarse en buen estado de salud, con sus vacunas al día y desparasitación vigente.\n3. Supervisión y control: Los perros deben permanecer siempre bajo supervisión y con correa en las áreas comunes. Los gatos deben permanecer dentro de la cabaña o bajo control con guacal o arnés para evitar escapes.\n4. Respeto por la fauna y el entorno natural: No está permitido que las mascotas persigan, cacen o alteren aves u otros animales del entorno natural del Ecolodge.\n5. Zonas restringidas: Las mascotas no deben ingresar al jacuzzi, la ducha panorámica ni a las camas o al mobiliario interior. El huésped podrá usar protectores si desea permitir el acceso a ciertas áreas de la cabaña.\n6. Higiene y limpieza: Los dueños son responsables de recoger los desechos de sus mascotas y mantener las áreas limpias.\n7. Comportamiento: Si la mascota presenta comportamientos agresivos, destructivos, ruidos constantes o marcaje excesivo que afecten la tranquilidad del lugar o de otros huéspedes, el Ecolodge podrá solicitar acciones correctivas.\n8. Responsabilidad por daños: Cualquier daño ocasionado por la mascota a las instalaciones, mobiliario o textiles será asumido por el huésped.',
            body_en:
              'At La Font Ecolodge we love animals and understand they are part of the family. To ensure a harmonious stay with nature, other guests, and our facilities, please keep the following guidelines in mind:\n\n1. Allowed number: A maximum of two (2) pets per cabin is permitted.\n2. Health status: Pets must be in good health, with up-to-date vaccinations and deworming.\n3. Supervision & control: Dogs must remain supervised and on a leash in common areas at all times. Cats must remain inside the cabin or under control in a carrier or harness to prevent escapes.\n4. Respect for wildlife & nature: Pets are not allowed to chase, hunt, or disturb birds or other wildlife around the Ecolodge.\n5. Restricted areas: Pets may not enter the jacuzzi, panoramic shower, beds, or indoor furniture. Guests may use protective covers if they wish to allow access to certain areas of the cabin.\n6. Hygiene & cleanliness: Owners are responsible for picking up after their pets and keeping all areas clean.\n7. Behavior: If a pet exhibits aggressive or destructive behavior, constant noise, or excessive marking that disturbs other guests or the serenity of the property, the Ecolodge may request corrective measures.\n8. Liability for damages: Any damage caused by the pet to facilities, furniture, or linens will be covered by the guest.',
          },
          {
            title_es: 'Ambiente de Descanso',
            title_en: 'Peaceful Sanctuary',
            body_es: 'La Font Ecolodge está diseñado para el descanso silencioso en naturaleza. Estacionamiento privado gratuito y Wi-Fi en todas las suites.',
            body_en: 'La Font Ecolodge is designed for serene nature rest. Complimentary private parking and high-speed Wi-Fi across all suites.',
          },
        ],
      },
    };

    for (const [key, content] of Object.entries(sections)) {
      execute(
        'INSERT OR IGNORE INTO cms_sections (section_key, content_json) VALUES (?, ?)',
        [key, JSON.stringify(content)],
        false
      );
    }
  }
}
