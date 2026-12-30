import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { env } from './env.js';
import { seedInitialData } from '../utils/seed.js';

let db = null;
const dbFilePath = path.join(env.dataDir, 'lafont.sqlite');

export function saveDatabase() {
  if (!db) return;
  fs.mkdirSync(env.dataDir, { recursive: true });
  const data = db.export();
  const tempPath = `${dbFilePath}.tmp`;
  fs.writeFileSync(tempPath, Buffer.from(data));
  fs.renameSync(tempPath, dbFilePath);
}

/**
 * Parameterized query helpers (100% SQL injection proof)
 */
export function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    return rows;
  } finally {
    stmt.free();
  }
}

export function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export function execute(sql, params = [], persist = true) {
  db.run(sql, params);
  const lastIdRow = queryOne('SELECT last_insert_rowid() AS id');
  if (persist) saveDatabase();
  return { lastInsertRowid: lastIdRow?.id ?? null };
}

export async function initDatabase() {
  fs.mkdirSync(env.dataDir, { recursive: true });
  fs.mkdirSync(env.uploadsDir, { recursive: true });

  const SQL = await initSqlJs();
  if (fs.existsSync(dbFilePath)) {
    const fileBuffer = fs.readFileSync(dbFilePath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run('PRAGMA foreign_keys = ON;');

  // Create normalized schema
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      failed_attempts INTEGER NOT NULL DEFAULT 0,
      locked_until TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS cabins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name_es TEXT NOT NULL,
      name_en TEXT NOT NULL,
      subtitle_es TEXT NOT NULL DEFAULT '',
      subtitle_en TEXT NOT NULL DEFAULT '',
      description_es TEXT NOT NULL DEFAULT '',
      description_en TEXT NOT NULL DEFAULT '',
      price_per_night INTEGER NOT NULL DEFAULT 0,
      premium_price_per_night INTEGER NOT NULL DEFAULT 0,
      max_guests INTEGER NOT NULL DEFAULT 2,
      size_sqm INTEGER NOT NULL DEFAULT 60,
      bed_type_es TEXT NOT NULL DEFAULT '1 Cama King Extra Grande',
      bed_type_en TEXT NOT NULL DEFAULT '1 Extra-Large King Bed',
      view_es TEXT NOT NULL DEFAULT 'Vista panorámica a la montaña',
      view_en TEXT NOT NULL DEFAULT 'Panoramic mountain view',
      amenities_json TEXT NOT NULL DEFAULT '[]',
      images_json TEXT NOT NULL DEFAULT '[]',
      featured INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      ical_import_url TEXT NOT NULL DEFAULT '',
      calendar_keywords TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS blocked_dates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cabin_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'manual',
      reason TEXT NOT NULL DEFAULT '',
      reservation_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(cabin_id, date),
      FOREIGN KEY (cabin_id) REFERENCES cabins(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      cabin_id INTEGER NOT NULL,
      guest_name TEXT NOT NULL,
      guest_email TEXT NOT NULL,
      guest_phone TEXT NOT NULL,
      check_in TEXT NOT NULL,
      check_out TEXT NOT NULL,
      nights INTEGER NOT NULL,
      guests_count INTEGER NOT NULL DEFAULT 2,
      extras_json TEXT NOT NULL DEFAULT '[]',
      estimated_total INTEGER NOT NULL DEFAULT 0,
      special_requests TEXT NOT NULL DEFAULT '',
      language TEXT NOT NULL DEFAULT 'es',
      status TEXT NOT NULL DEFAULT 'pending',
      admin_notes TEXT NOT NULL DEFAULT '',
      google_event_id TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (cabin_id) REFERENCES cabins(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cms_sections (
      section_key TEXT PRIMARY KEY,
      content_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_email TEXT NOT NULL,
      action TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      ip_address TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS page_visits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      visit_date TEXT NOT NULL,
      path TEXT NOT NULL DEFAULT '/',
      source TEXT NOT NULL DEFAULT 'Directo',
      visitor_hash TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_page_visits_date ON page_visits(visit_date);
  `);

  // Non-destructive column migrations for existing databases
  const cabinCols = new Set(queryAll('PRAGMA table_info(cabins)').map((c) => c.name));
  if (!cabinCols.has('calendar_keywords')) {
    db.run("ALTER TABLE cabins ADD COLUMN calendar_keywords TEXT NOT NULL DEFAULT ''");
  }
  if (!cabinCols.has('premium_price_per_night')) {
    db.run('ALTER TABLE cabins ADD COLUMN premium_price_per_night INTEGER NOT NULL DEFAULT 0');
  }
  const reservationCols = new Set(queryAll('PRAGMA table_info(reservations)').map((c) => c.name));
  if (!reservationCols.has('google_event_id')) {
    db.run("ALTER TABLE reservations ADD COLUMN google_event_id TEXT NOT NULL DEFAULT ''");
  }

  // Create default admin user if none exists
  const existingAdmin = queryOne('SELECT id FROM users WHERE role = ?', ['admin']);
  if (!existingAdmin) {
    const hash = await bcrypt.hash(env.adminInitialPassword, 12);
    execute(
      'INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)',
      [env.adminEmail.toLowerCase(), 'Administrador La Font', hash, 'admin'],
      false
    );
  }

  // Seed realistic La Font Ecolodge bilingual data if empty
  seedInitialData({ queryOne, execute });

  // Non-destructive data correction: update legacy "Vía Las Gurrías" address to "Vereda Las Gurrías"
  db.run(`
    UPDATE site_settings
    SET value = REPLACE(REPLACE(REPLACE(value, 'Vía Las Gurrías', 'Vereda Las Gurrías'), 'Via Las Gurrias', 'Vereda Las Gurrías'), 'via las Gurrias', 'Vereda Las Gurrías'),
        updated_at = datetime('now')
    WHERE key IN ('address_es', 'address_en')
      AND (value LIKE '%Vía Las Gurrías%' OR value LIKE '%Via Las Gurrias%' OR value LIKE '%via las Gurrias%');
  `);

  // One-time non-destructive CMS enrichment: add "Taller de Barismo" (coming_soon) to experiences reel if not migrated yet
  const barismoFlag = queryOne('SELECT value FROM site_settings WHERE key = ?', [
    'migration_v2_barismo_reel',
  ]);
  if (!barismoFlag) {
    const expRow = queryOne('SELECT content_json FROM cms_sections WHERE section_key = ?', [
      'experiences',
    ]);
    if (expRow?.content_json) {
      try {
        const expData = JSON.parse(expRow.content_json);
        const items = Array.isArray(expData.items) ? expData.items : [];
        const hasBarismo = items.some(
          (it) =>
            it.id === 'exp-barismo' ||
            String(it.name_es || '')
              .toLowerCase()
              .includes('barismo')
        );
        if (!hasBarismo) {
          expData.items = [
            ...items,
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
          ];
          execute(
            `UPDATE cms_sections SET content_json = ?, updated_at = datetime('now') WHERE section_key = 'experiences'`,
            [JSON.stringify(expData)],
            false
          );
        }
      } catch {
        // ignore malformed custom JSON
      }
    }
    execute(
      `INSERT OR IGNORE INTO site_settings (key, value) VALUES ('migration_v2_barismo_reel', '1')`,
      [],
      false
    );
  }

  // Clean legacy placeholder instagram_url ('https://www.instagram.com/') once so empty icon isn't shown before admin sets real profile
  const socialCleanFlag = queryOne('SELECT value FROM site_settings WHERE key = ?', [
    'migration_v2_social_placeholder_clean',
  ]);
  if (!socialCleanFlag) {
    db.run(`
      UPDATE site_settings
      SET value = '', updated_at = datetime('now')
      WHERE key = 'instagram_url' AND value IN ('https://www.instagram.com/', 'https://www.instagram.com');
    `);
    execute(
      `INSERT OR IGNORE INTO site_settings (key, value) VALUES ('migration_v2_social_placeholder_clean', '1')`,
      [],
      false
    );
  }

  // One-time non-destructive migration: activate built-in /videos/hero-demo.mp4 when hero has no valid video yet
  const heroDemoFlag = queryOne('SELECT value FROM site_settings WHERE key = ?', [
    'migration_v3_hero_demo_video',
  ]);
  if (!heroDemoFlag) {
    const heroRow = queryOne('SELECT content_json FROM cms_sections WHERE section_key = ?', [
      'hero',
    ]);
    if (heroRow?.content_json) {
      try {
        const heroData = JSON.parse(heroRow.content_json);
        const currentVideo = String(heroData.video_url || '').trim();
        let missingLocalUpload = false;
        if (currentVideo.startsWith('/uploads/') || currentVideo.startsWith('/api/uploads/')) {
          const fname = path.basename(currentVideo);
          missingLocalUpload = !fs.existsSync(path.join(env.uploadsDir, fname));
        }
        if (!currentVideo || missingLocalUpload) {
          heroData.video_url = '/videos/hero-demo.mp4';
          if (heroData.video_overlay === undefined) heroData.video_overlay = 'medium';
          if (heroData.show_editorial_text === undefined) heroData.show_editorial_text = true;
          execute(
            `UPDATE cms_sections SET content_json = ?, updated_at = datetime('now') WHERE section_key = 'hero'`,
            [JSON.stringify(heroData)],
            false
          );
        }
      } catch {
        // ignore malformed custom JSON
      }
    }
    execute(
      `INSERT OR IGNORE INTO site_settings (key, value) VALUES ('migration_v3_hero_demo_video', '1')`,
      [],
      false
    );
  }

  // One-time non-destructive migration: update Booking score (9.9/10), add Google score (5.0/5), and Buenavista altitude (1.477 msnm)
  const scoresMigrationFlag = queryOne('SELECT value FROM site_settings WHERE key = ?', [
    'migration_v4_scores_and_altitude',
  ]);
  if (!scoresMigrationFlag) {
    db.run(`
      UPDATE site_settings
      SET value = '9.9', updated_at = datetime('now')
      WHERE key = 'booking_score' AND value IN ('9.6', '');
    `);
    execute(
      `INSERT OR IGNORE INTO site_settings (key, value) VALUES ('google_score', '5.0')`,
      [],
      false
    );

    const philRow = queryOne('SELECT content_json FROM cms_sections WHERE section_key = ?', [
      'philosophy',
    ]);
    if (philRow?.content_json) {
      try {
        const philData = JSON.parse(philRow.content_json);
        const existingHighlights = Array.isArray(philData.highlights) ? philData.highlights : [];
        let hasGoogle = existingHighlights.some((h) =>
          String(h?.label_es || h?.label_en || '')
            .toLowerCase()
            .includes('google')
        );

        let updatedHighlights = existingHighlights.map((h) => {
          const val = String(h?.value || '');
          const lblEs = String(h?.label_es || '');
          if (val.includes('9.6') || lblEs.toLowerCase().includes('booking')) {
            return {
              value: '9.9/10',
              label_es: 'Calificación en Booking.com',
              label_en: 'Booking.com Guest Score',
            };
          }
          if (val.includes('1.500') || val.includes('1500') || lblEs.toLowerCase().includes('altitud')) {
            return {
              value: '1.477 msnm',
              label_es: 'Altitud en Buenavista',
              label_en: 'Buenavista Altitude',
            };
          }
          return h;
        });

        if (!hasGoogle) {
          const googleItem = {
            value: '5.0/5',
            label_es: 'Calificación en Google',
            label_en: 'Google Reviews Score',
          };
          const privacyIdx = updatedHighlights.findIndex((h) =>
            String(h?.value || '').includes('100%')
          );
          if (privacyIdx >= 0) {
            updatedHighlights.splice(privacyIdx, 1);
          }
          updatedHighlights.splice(Math.min(1, updatedHighlights.length), 0, googleItem);
        }

        philData.highlights = updatedHighlights;
        execute(
          `UPDATE cms_sections SET content_json = ?, updated_at = datetime('now') WHERE section_key = 'philosophy'`,
          [JSON.stringify(philData)],
          false
        );
      } catch {
        // ignore malformed custom JSON
      }
    }

    execute(
      `INSERT OR IGNORE INTO site_settings (key, value) VALUES ('migration_v4_scores_and_altitude', '1')`,
      [],
      false
    );
  }

  // One-time non-destructive migration: purge all stock demo photos (/images/ecolodge/*)
  // from cms_sections and cabins while preserving every real photo/video uploaded by the admin
  const removeDemoImgFlag = queryOne('SELECT value FROM site_settings WHERE key = ?', [
    'migration_v5_remove_demo_images',
  ]);
  if (!removeDemoImgFlag) {
    const isDemoPhoto = (val) =>
      typeof val === 'string' && val.trim().toLowerCase().includes('/images/ecolodge/');

    const stripDemoPhotosDeep = (node) => {
      if (Array.isArray(node)) {
        return node
          .map((item) => {
            if (typeof item === 'string') return isDemoPhoto(item) ? null : item;
            if (item && typeof item === 'object') {
              if (isDemoPhoto(item.url)) return null;
              return stripDemoPhotosDeep(item);
            }
            return item;
          })
          .filter((item) => item !== null);
      }
      if (node && typeof node === 'object') {
        const out = {};
        for (const [k, v] of Object.entries(node)) {
          if ((k === 'image_url' || k === 'url') && isDemoPhoto(v)) {
            out[k] = '';
          } else {
            out[k] = stripDemoPhotosDeep(v);
          }
        }
        return out;
      }
      return node;
    };

    const allSections = queryAll('SELECT section_key, content_json FROM cms_sections');
    for (const row of allSections) {
      if (!row.content_json || !row.content_json.includes('/images/ecolodge/')) continue;
      try {
        const cleaned = stripDemoPhotosDeep(JSON.parse(row.content_json));
        execute(
          `UPDATE cms_sections SET content_json = ?, updated_at = datetime('now') WHERE section_key = ?`,
          [JSON.stringify(cleaned), row.section_key],
          false
        );
      } catch {
        // ignore malformed custom JSON
      }
    }

    const allCabins = queryAll('SELECT id, images_json FROM cabins');
    for (const c of allCabins) {
      if (!c.images_json || !c.images_json.includes('/images/ecolodge/')) continue;
      try {
        const imgs = JSON.parse(c.images_json);
        const cleaned = Array.isArray(imgs) ? imgs.filter((u) => !isDemoPhoto(u)) : [];
        execute(
          `UPDATE cabins SET images_json = ?, updated_at = datetime('now') WHERE id = ?`,
          [JSON.stringify(cleaned), c.id],
          false
        );
      } catch {
        // ignore malformed JSON
      }
    }

    execute(
      `INSERT OR IGNORE INTO site_settings (key, value) VALUES ('migration_v5_remove_demo_images', '1')`,
      [],
      false
    );
  }

  // One-time non-destructive migration: add editable "cabins" CMS section header for existing databases
  const cabinsCmsFlag = queryOne('SELECT value FROM site_settings WHERE key = ?', [
    'migration_v6_cabins_cms_section',
  ]);
  if (!cabinsCmsFlag) {
    const existingCabinsSection = queryOne(
      'SELECT section_key FROM cms_sections WHERE section_key = ?',
      ['cabins']
    );
    if (!existingCabinsSection) {
      const defaultCabinsSection = {
        eyebrow_es: 'ALOJAMIENTOS DE AUTOR',
        eyebrow_en: 'SIGNATURE ACCOMMODATIONS',
        title_es: 'Refugios diseñados para el descanso profundo',
        title_en: 'Sanctuaries crafted for deep rest',
        subtitle_es:
          'Cada cabaña combina privacidad absoluta, ventanales panorámicos y desayuno artesanal incluido. Consulta disponibilidad en tiempo real y reserva directo.',
        subtitle_en:
          'Every cabin blends total privacy, panoramic mountain glass, and complimentary artisanal breakfast. Check real-time availability and book direct.',
      };
      execute(
        'INSERT OR IGNORE INTO cms_sections (section_key, content_json) VALUES (?, ?)',
        ['cabins', JSON.stringify(defaultCabinsSection)],
        false
      );
    }
    execute(
      `INSERT OR IGNORE INTO site_settings (key, value) VALUES ('migration_v6_cabins_cms_section', '1')`,
      [],
      false
    );
  }

  // One-time non-destructive migration: update map coordinates to exact 4°21'20.2"N 75°44'19.7"W
  const mapCoordsFlag = queryOne('SELECT value FROM site_settings WHERE key = ?', [
    'migration_v7_exact_map_coords',
  ]);
  if (!mapCoordsFlag) {
    db.run(`
      UPDATE site_settings
      SET value = '4.355611', updated_at = datetime('now')
      WHERE key = 'map_lat';
    `);
    db.run(`
      UPDATE site_settings
      SET value = '-75.738806', updated_at = datetime('now')
      WHERE key = 'map_lng';
    `);
    execute(
      `INSERT OR IGNORE INTO site_settings (key, value) VALUES ('map_lat', '4.355611')`,
      [],
      false
    );
    execute(
      `INSERT OR IGNORE INTO site_settings (key, value) VALUES ('map_lng', '-75.738806')`,
      [],
      false
    );
    execute(
      `INSERT OR IGNORE INTO site_settings (key, value) VALUES ('migration_v7_exact_map_coords', '1')`,
      [],
      false
    );
  }

  // One-time non-destructive migration: set official La Font Ecolodge Google Maps Place coordinates (4.3737728, -75.7306276)
  const placeCoordsFlag = queryOne('SELECT value FROM site_settings WHERE key = ?', [
    'migration_v8_lafont_place_coords',
  ]);
  if (!placeCoordsFlag) {
    db.run(`
      UPDATE site_settings
      SET value = '4.3737728', updated_at = datetime('now')
      WHERE key = 'map_lat';
    `);
    db.run(`
      UPDATE site_settings
      SET value = '-75.7306276', updated_at = datetime('now')
      WHERE key = 'map_lng';
    `);
    execute(
      `INSERT OR IGNORE INTO site_settings (key, value) VALUES ('map_lat', '4.3737728')`,
      [],
      false
    );
    execute(
      `INSERT OR IGNORE INTO site_settings (key, value) VALUES ('map_lng', '-75.7306276')`,
      [],
      false
    );
    execute(
      `INSERT OR IGNORE INTO site_settings (key, value) VALUES ('migration_v8_lafont_place_coords', '1')`,
      [],
      false
    );
  }

  // One-time non-destructive migration: update Booking (+118) and Google (+300) verified reviews counts
  const reviewsCountFlag = queryOne('SELECT value FROM site_settings WHERE key = ?', [
    'migration_v9_reviews_counts',
  ]);
  if (!reviewsCountFlag) {
    db.run(`
      UPDATE site_settings
      SET value = '118', updated_at = datetime('now')
      WHERE key = 'booking_reviews_count' AND value IN ('128', '');
    `);
    execute(
      `INSERT OR IGNORE INTO site_settings (key, value) VALUES ('booking_reviews_count', '118')`,
      [],
      false
    );
    execute(
      `INSERT OR IGNORE INTO site_settings (key, value) VALUES ('google_reviews_count', '300')`,
      [],
      false
    );
    execute(
      `INSERT OR IGNORE INTO site_settings (key, value) VALUES ('migration_v9_reviews_counts', '1')`,
      [],
      false
    );
  }

  // One-time non-destructive migration: remove duplicate Booking/Google rating cards from Philosophy highlights
  const philCleanFlag = queryOne('SELECT value FROM site_settings WHERE key = ?', [
    'migration_v10_remove_duplicate_scores_from_philosophy',
  ]);
  if (!philCleanFlag) {
    const philRow = queryOne('SELECT content_json FROM cms_sections WHERE section_key = ?', [
      'philosophy',
    ]);
    if (philRow?.content_json) {
      try {
        const philData = JSON.parse(philRow.content_json);
        if (Array.isArray(philData.highlights)) {
          philData.highlights = philData.highlights.filter((h) => {
            const label = `${h?.label_es || ''} ${h?.label_en || ''}`.toLowerCase();
            return !label.includes('booking') && !label.includes('google');
          });
          execute(
            `UPDATE cms_sections SET content_json = ?, updated_at = datetime('now') WHERE section_key = 'philosophy'`,
            [JSON.stringify(philData)],
            false
          );
        }
      } catch {
        // ignore malformed custom JSON
      }
    }
    execute(
      `INSERT OR IGNORE INTO site_settings (key, value) VALUES ('migration_v10_remove_duplicate_scores_from_philosophy', '1')`,
      [],
      false
    );
  }

  // One-time non-destructive migration: insert editable Pet Policy right before "Cargos Adicionales y Penalizaciones"
  const petsPolicyFlag = queryOne('SELECT value FROM site_settings WHERE key = ?', [
    'migration_v11_pets_policy',
  ]);
  if (!petsPolicyFlag) {
    const polRow = queryOne('SELECT content_json FROM cms_sections WHERE section_key = ?', [
      'policies',
    ]);
    if (polRow?.content_json) {
      try {
        const polData = JSON.parse(polRow.content_json);
        const rules = Array.isArray(polData.rules) ? [...polData.rules] : [];
        const hasPets = rules.some(
          (r) => r?.type === 'pets' || /mascota|pet/i.test(`${r?.title_es || ''} ${r?.title_en || ''}`)
        );
        if (!hasPets) {
          const petRule = {
            type: 'pets',
            title_es: 'Política para huéspedes con mascotas',
            title_en: 'Pet-Friendly Stay Policy',
            body_es:
              'En La Font Ecolodge amamos a los animales y entendemos que son parte de la familia. Para garantizar una convivencia armónica con la naturaleza, otros huéspedes y nuestras instalaciones, te invitamos a tener en cuenta las siguientes condiciones:\n\n1. Cantidad permitida: Se permite el ingreso de máximo dos (2) mascotas por cabaña.\n2. Estado de salud: Las mascotas deben encontrarse en buen estado de salud, con sus vacunas al día y desparasitación vigente.\n3. Supervisión y control: Los perros deben permanecer siempre bajo supervisión y con correa en las áreas comunes. Los gatos deben permanecer dentro de la cabaña o bajo control con guacal o arnés para evitar escapes.\n4. Respeto por la fauna y el entorno natural: No está permitido que las mascotas persigan, cacen o alteren aves u otros animales del entorno natural del Ecolodge.\n5. Zonas restringidas: Las mascotas no deben ingresar al jacuzzi, la ducha panorámica ni a las camas o al mobiliario interior. El huésped podrá usar protectores si desea permitir el acceso a ciertas áreas de la cabaña.\n6. Higiene y limpieza: Los dueños son responsables de recoger los desechos de sus mascotas y mantener las áreas limpias.\n7. Comportamiento: Si la mascota presenta comportamientos agresivos, destructivos, ruidos constantes o marcaje excesivo que afecten la tranquilidad del lugar o de otros huéspedes, el Ecolodge podrá solicitar acciones correctivas.\n8. Responsabilidad por daños: Cualquier daño ocasionado por la mascota a las instalaciones, mobiliario o textiles será asumido por el huésped.',
            body_en:
              'At La Font Ecolodge we love animals and understand they are part of the family. To ensure a harmonious stay with nature, other guests, and our facilities, please keep the following guidelines in mind:\n\n1. Allowed number: A maximum of two (2) pets per cabin is permitted.\n2. Health status: Pets must be in good health, with up-to-date vaccinations and deworming.\n3. Supervision & control: Dogs must remain supervised and on a leash in common areas at all times. Cats must remain inside the cabin or under control in a carrier or harness to prevent escapes.\n4. Respect for wildlife & nature: Pets are not allowed to chase, hunt, or disturb birds or other wildlife around the Ecolodge.\n5. Restricted areas: Pets may not enter the jacuzzi, panoramic shower, beds, or indoor furniture. Guests may use protective covers if they wish to allow access to certain areas of the cabin.\n6. Hygiene & cleanliness: Owners are responsible for picking up after their pets and keeping all areas clean.\n7. Behavior: If a pet exhibits aggressive or destructive behavior, constant noise, or excessive marking that disturbs other guests or the serenity of the property, the Ecolodge may request corrective measures.\n8. Liability for damages: Any damage caused by the pet to facilities, furniture, or linens will be covered by the guest.',
          };

          const cargosIdx = rules.findIndex((r) =>
            /cargo|penaliz/i.test(`${r?.title_es || ''} ${r?.title_en || ''}`)
          );
          if (cargosIdx >= 0) {
            rules.splice(cargosIdx, 0, petRule);
          } else {
            rules.push(petRule);
          }
          polData.rules = rules;
          execute(
            `UPDATE cms_sections SET content_json = ?, updated_at = datetime('now') WHERE section_key = 'policies'`,
            [JSON.stringify(polData)],
            false
          );
        }
      } catch {
        // ignore malformed custom JSON
      }
    }
    execute(
      `INSERT OR IGNORE INTO site_settings (key, value) VALUES ('migration_v11_pets_policy', '1')`,
      [],
      false
    );
  }

  saveDatabase();
  return db;
}

export function logAudit(userEmail, action, details = '', ip = '') {
  try {
    execute(
      'INSERT INTO audit_logs (user_email, action, details, ip_address) VALUES (?, ?, ?, ?)',
      [String(userEmail || 'system').slice(0, 120), String(action).slice(0, 100), String(details).slice(0, 500), String(ip).slice(0, 64)]
    );
  } catch {
    // Non-blocking audit log failure
  }
}
