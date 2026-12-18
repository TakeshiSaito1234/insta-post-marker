/**
 * IndexedDB Wrapper & Storage Management
 * Instagram投稿メーカー
 */

const DB_NAME = 'InstaPostMakerDB';
const DB_VERSION = 2;

// Default Seed Templates
const DEFAULT_TEMPLATES = [
  {
    id: 'tmpl_plant_intro',
    name: '植物紹介',
    content: `🌱 {植物名}

🌍 Origin：{原産地}
🏷️ 管理番号：{管理番号}
📅 Age：{樹齢}
🏷️ 学名：{学名}

📝 {コメント}

{ハッシュタグ}`,
    createdAt: Date.now() - 50000,
    updatedAt: Date.now() - 50000
  },
  {
    id: 'tmpl_growth_record',
    name: '成長記録',
    content: `🌿 【成長記録】{植物名} (No.{管理番号})

🗓 撮影日：{撮影日}
📏 サイズ・変化：{サイズや新芽の様子}
💧 水やり・管理：{管理環境}

📝 {コメント}

{ハッシュタグ}`,
    createdAt: Date.now() - 40000,
    updatedAt: Date.now() - 40000
  },
  {
    id: 'tmpl_new_plant',
    name: '新しい植物のお迎え',
    content: `✨ NEW IN! 新しい仲間をお迎えしました

🪴 植物名：{植物名}
🏷️ 管理番号：{管理番号}
🌍 原産地：{原産地}
🏪 入手先：{入手先}
📅 入手日：{入手日}
🔍 特徴・メモ：{メモ}

これからの成長が楽しみです！大切に育てます🌱

📝 {コメント}

{ハッシュタグ}`,
    createdAt: Date.now() - 30000,
    updatedAt: Date.now() - 30000
  },
  {
    id: 'tmpl_flower_fruit',
    name: '開花・結実報告',
    content: `🌸 【開花・結実報告】{植物名}

🎉 状況：{開花または結実の様子}
⏱ 開花までの期間：{栽培期間}
🍓 味・香り・特徴：{味や香りの感想}

📝 {コメント}

{ハッシュタグ}`,
    createdAt: Date.now() - 20000,
    updatedAt: Date.now() - 20000
  },
  {
    id: 'tmpl_daily_post',
    name: '日常投稿',
    content: `☀️ 今日のベランダ・温室より

🌿 ピックアップ：{植物名}
🌡 今日の天気・気温：{天気気温}

📝 {コメント}

{ハッシュタグ}`,
    createdAt: Date.now() - 10000,
    updatedAt: Date.now() - 10000
  }
];

// Default Seed Hashtag Sets
const DEFAULT_HASHTAG_SETS = [
  {
    id: 'tag_plinia',
    name: 'Plinia用',
    tags: '#Plinia #Jaboticaba #熱帯果樹 #植物育成 #ジャボチカバ #珍奇植物 #果樹栽培',
    createdAt: Date.now() - 30000,
    updatedAt: Date.now() - 30000
  },
  {
    id: 'tag_eugenia',
    name: 'Eugenia用',
    tags: '#Eugenia #熱帯果樹 #植物栽培 #ピタンガ #フトモモ科 #レアプランツ #実生',
    createdAt: Date.now() - 20000,
    updatedAt: Date.now() - 20000
  },
  {
    id: 'tag_general_plant',
    name: '一般植物用',
    tags: '#植物のある暮らし #植物好きな人と繋がりたい #観葉植物 #ボタニカルライフ #グリーンインテリア #plantslover',
    createdAt: Date.now() - 10000,
    updatedAt: Date.now() - 10000
  }
];

// Default Seed Plant Profiles
const DEFAULT_PLANT_PROFILES = [
  {
    id: 'plant_plinia_longi',
    name: 'Plinia longiacuminata',
    origin: 'Brazil',
    managementCode: 'PL-001',
    acquireDate: '2026/10/15',
    cultivateDate: '2026/10/20',
    scientificName: 'Plinia longiacuminata',
    age: '実生2年',
    source: '海外輸入種子実生',
    memo: 'ピンク果実タイプ。新葉が赤く美しい。',
    createdAt: Date.now() - 30000,
    updatedAt: Date.now() - 30000
  },
  {
    id: 'plant_plinia_cauli',
    name: 'Plinia cauliflora (大葉ジャボチカバ)',
    origin: 'Brazil',
    managementCode: 'PL-002',
    acquireDate: '2025/05/10',
    cultivateDate: '2025/05/12',
    scientificName: 'Plinia cauliflora',
    age: '接木5年生',
    source: '国内ナーセリー',
    memo: '四季なり性。大粒で糖度が高くジューシー。',
    createdAt: Date.now() - 20000,
    updatedAt: Date.now() - 20000
  },
  {
    id: 'plant_eugenia_pyri',
    name: 'Eugenia pyriformis (ウヴァイヤ)',
    origin: 'South America (Paraguay/Brazil)',
    managementCode: 'EU-001',
    acquireDate: '2026/04/01',
    cultivateDate: '2026/04/05',
    scientificName: 'Eugenia pyriformis',
    age: '実生1年',
    source: '愛好家トレード',
    memo: '芳香性のある黄色い果実。耐寒性ややあり。',
    createdAt: Date.now() - 10000,
    updatedAt: Date.now() - 10000
  }
];

class AppDatabase {
  constructor() {
    this.db = null;
    this.initPromise = this._init();
  }

  _init() {
    return new Promise((resolve, reject) => {
      try {
        if (!window.indexedDB) {
          console.warn('IndexedDB is not supported');
          resolve(null);
          return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
          const db = event.target.result;

          // Templates Store
          if (!db.objectStoreNames.contains('templates')) {
            const tmplStore = db.createObjectStore('templates', { keyPath: 'id' });
            tmplStore.createIndex('updatedAt', 'updatedAt', { unique: false });
          }

          // Hashtag Sets Store
          if (!db.objectStoreNames.contains('hashtags')) {
            const tagStore = db.createObjectStore('hashtags', { keyPath: 'id' });
            tagStore.createIndex('updatedAt', 'updatedAt', { unique: false });
          }

          // History Store
          if (!db.objectStoreNames.contains('history')) {
            const histStore = db.createObjectStore('history', { keyPath: 'id' });
            histStore.createIndex('createdAt', 'createdAt', { unique: false });
          }

          // Plants Profiles Store
          if (!db.objectStoreNames.contains('plants')) {
            const plantStore = db.createObjectStore('plants', { keyPath: 'id' });
            plantStore.createIndex('updatedAt', 'updatedAt', { unique: false });
          }

          // App State Store (key-value)
          if (!db.objectStoreNames.contains('appState')) {
            db.createObjectStore('appState', { keyPath: 'key' });
          }
        };

        request.onsuccess = async (event) => {
          this.db = event.target.result;
          try {
            await this._seedDefaultsDirectly();
          } catch (seedErr) {
            console.warn('Seeding warning:', seedErr);
          }
          resolve(this.db);
        };

        request.onerror = (event) => {
          console.error('IndexedDB open error:', event.target.error);
          resolve(null); // Resolve with null instead of rejecting so app can still boot
        };
      } catch (err) {
        console.error('IndexedDB init error:', err);
        resolve(null);
      }
    });
  }

  async ready() {
    return this.initPromise;
  }

  // Direct seed without calling ready() to avoid deadlock
  async _seedDefaultsDirectly() {
    if (!this.db) return;

    const countStore = (storeName) => {
      return new Promise((resolve) => {
        try {
          const tx = this.db.transaction(storeName, 'readonly');
          const req = tx.objectStore(storeName).count();
          req.onsuccess = () => resolve(req.result || 0);
          req.onerror = () => resolve(0);
        } catch (e) {
          resolve(0);
        }
      });
    };

    const putItems = (storeName, items) => {
      return new Promise((resolve) => {
        try {
          const tx = this.db.transaction(storeName, 'readwrite');
          const store = tx.objectStore(storeName);
          for (const item of items) {
            store.put(item);
          }
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (e) {
          resolve();
        }
      });
    };

    const tmplCount = await countStore('templates');
    if (tmplCount === 0) {
      await putItems('templates', DEFAULT_TEMPLATES);
    }

    const tagCount = await countStore('hashtags');
    if (tagCount === 0) {
      await putItems('hashtags', DEFAULT_HASHTAG_SETS);
    }

    const plantCount = await countStore('plants');
    if (plantCount === 0) {
      await putItems('plants', DEFAULT_PLANT_PROFILES);
    }

    // Set default template ID if not present
    await new Promise((resolve) => {
      try {
        const tx = this.db.transaction('appState', 'readwrite');
        const store = tx.objectStore('appState');
        const req = store.get('lastTemplateId');
        req.onsuccess = () => {
          if (!req.result) {
            store.put({ key: 'lastTemplateId', value: 'tmpl_plant_intro' });
          }
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (e) {
        resolve();
      }
    });
  }

  // --- Templates CRUD ---
  async getAllTemplates() {
    await this.ready();
    return new Promise((resolve) => {
      if (!this.db) {
        resolve(DEFAULT_TEMPLATES);
        return;
      }
      try {
        const tx = this.db.transaction('templates', 'readonly');
        const store = tx.objectStore('templates');
        const req = store.getAll();
        req.onsuccess = () => {
          const items = req.result || [];
          items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
          resolve(items.length > 0 ? items : DEFAULT_TEMPLATES);
        };
        req.onerror = () => resolve(DEFAULT_TEMPLATES);
      } catch (e) {
        console.error('getAllTemplates error:', e);
        resolve(DEFAULT_TEMPLATES);
      }
    });
  }

  async getTemplate(id) {
    await this.ready();
    return new Promise((resolve) => {
      if (!this.db) {
        resolve(DEFAULT_TEMPLATES.find(t => t.id === id) || null);
        return;
      }
      try {
        const tx = this.db.transaction('templates', 'readonly');
        const req = tx.objectStore('templates').get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
  }

  async saveTemplate(template) {
    await this.ready();
    const item = {
      ...template,
      id: template.id || 'tmpl_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
      updatedAt: Date.now(),
      createdAt: template.createdAt || Date.now()
    };
    return new Promise((resolve) => {
      if (!this.db) {
        resolve(item);
        return;
      }
      try {
        const tx = this.db.transaction('templates', 'readwrite');
        tx.objectStore('templates').put(item);
        tx.oncomplete = () => resolve(item);
        tx.onerror = () => resolve(item);
      } catch (e) {
        resolve(item);
      }
    });
  }

  async deleteTemplate(id) {
    await this.ready();
    return new Promise((resolve) => {
      if (!this.db) {
        resolve();
        return;
      }
      try {
        const tx = this.db.transaction('templates', 'readwrite');
        tx.objectStore('templates').delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (e) {
        resolve();
      }
    });
  }

  // --- Plant Profiles CRUD ---
  async getAllPlants() {
    await this.ready();
    return new Promise((resolve) => {
      if (!this.db) {
        resolve(DEFAULT_PLANT_PROFILES);
        return;
      }
      try {
        const tx = this.db.transaction('plants', 'readonly');
        const req = tx.objectStore('plants').getAll();
        req.onsuccess = () => {
          const items = req.result || [];
          items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
          resolve(items.length > 0 ? items : DEFAULT_PLANT_PROFILES);
        };
        req.onerror = () => resolve(DEFAULT_PLANT_PROFILES);
      } catch (e) {
        resolve(DEFAULT_PLANT_PROFILES);
      }
    });
  }

  async getPlant(id) {
    await this.ready();
    return new Promise((resolve) => {
      if (!this.db) {
        resolve(DEFAULT_PLANT_PROFILES.find(p => p.id === id) || null);
        return;
      }
      try {
        const tx = this.db.transaction('plants', 'readonly');
        const req = tx.objectStore('plants').get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
  }

  async savePlant(plant) {
    await this.ready();
    const item = {
      ...plant,
      id: plant.id || 'plant_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
      updatedAt: Date.now(),
      createdAt: plant.createdAt || Date.now()
    };
    return new Promise((resolve) => {
      if (!this.db) {
        resolve(item);
        return;
      }
      try {
        const tx = this.db.transaction('plants', 'readwrite');
        tx.objectStore('plants').put(item);
        tx.oncomplete = () => resolve(item);
        tx.onerror = () => resolve(item);
      } catch (e) {
        resolve(item);
      }
    });
  }

  async deletePlant(id) {
    await this.ready();
    return new Promise((resolve) => {
      if (!this.db) {
        resolve();
        return;
      }
      try {
        const tx = this.db.transaction('plants', 'readwrite');
        tx.objectStore('plants').delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (e) {
        resolve();
      }
    });
  }

  // --- Hashtags CRUD ---
  async getAllHashtags() {
    await this.ready();
    return new Promise((resolve) => {
      if (!this.db) {
        resolve(DEFAULT_HASHTAG_SETS);
        return;
      }
      try {
        const tx = this.db.transaction('hashtags', 'readonly');
        const req = tx.objectStore('hashtags').getAll();
        req.onsuccess = () => {
          const items = req.result || [];
          items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
          resolve(items.length > 0 ? items : DEFAULT_HASHTAG_SETS);
        };
        req.onerror = () => resolve(DEFAULT_HASHTAG_SETS);
      } catch (e) {
        resolve(DEFAULT_HASHTAG_SETS);
      }
    });
  }

  async saveHashtagSet(set) {
    await this.ready();
    const item = {
      ...set,
      id: set.id || 'tag_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
      updatedAt: Date.now(),
      createdAt: set.createdAt || Date.now()
    };
    return new Promise((resolve) => {
      if (!this.db) {
        resolve(item);
        return;
      }
      try {
        const tx = this.db.transaction('hashtags', 'readwrite');
        tx.objectStore('hashtags').put(item);
        tx.oncomplete = () => resolve(item);
        tx.onerror = () => resolve(item);
      } catch (e) {
        resolve(item);
      }
    });
  }

  async deleteHashtagSet(id) {
    await this.ready();
    return new Promise((resolve) => {
      if (!this.db) {
        resolve();
        return;
      }
      try {
        const tx = this.db.transaction('hashtags', 'readwrite');
        tx.objectStore('hashtags').delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (e) {
        resolve();
      }
    });
  }

  // --- History CRUD ---
  async getAllHistory() {
    await this.ready();
    return new Promise((resolve) => {
      if (!this.db) {
        resolve([]);
        return;
      }
      try {
        const tx = this.db.transaction('history', 'readonly');
        const req = tx.objectStore('history').getAll();
        req.onsuccess = () => {
          const items = req.result || [];
          items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
          resolve(items);
        };
        req.onerror = () => resolve([]);
      } catch (e) {
        resolve([]);
      }
    });
  }

  async addHistory(item) {
    await this.ready();
    const record = {
      ...item,
      id: 'hist_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
      createdAt: Date.now()
    };
    return new Promise((resolve) => {
      if (!this.db) {
        resolve(record);
        return;
      }
      try {
        const tx = this.db.transaction('history', 'readwrite');
        tx.objectStore('history').put(record);
        tx.oncomplete = () => resolve(record);
        tx.onerror = () => resolve(record);
      } catch (e) {
        resolve(record);
      }
    });
  }

  async deleteHistory(id) {
    await this.ready();
    return new Promise((resolve) => {
      if (!this.db) {
        resolve();
        return;
      }
      try {
        const tx = this.db.transaction('history', 'readwrite');
        tx.objectStore('history').delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (e) {
        resolve();
      }
    });
  }

  async clearAllHistory() {
    await this.ready();
    return new Promise((resolve) => {
      if (!this.db) {
        resolve();
        return;
      }
      try {
        const tx = this.db.transaction('history', 'readwrite');
        tx.objectStore('history').clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (e) {
        resolve();
      }
    });
  }

  // --- App State (key-value) ---
  async getState(key) {
    await this.ready();
    return new Promise((resolve) => {
      if (!this.db) {
        try {
          const val = localStorage.getItem(`appState_${key}`);
          resolve(val ? JSON.parse(val) : null);
        } catch (e) {
          resolve(null);
        }
        return;
      }
      try {
        const tx = this.db.transaction('appState', 'readonly');
        const req = tx.objectStore('appState').get(key);
        req.onsuccess = () => resolve(req.result ? req.result.value : null);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
  }

  async setState(key, value) {
    await this.ready();
    return new Promise((resolve) => {
      if (!this.db) {
        try {
          localStorage.setItem(`appState_${key}`, JSON.stringify(value));
        } catch (e) {}
        resolve();
        return;
      }
      try {
        const tx = this.db.transaction('appState', 'readwrite');
        tx.objectStore('appState').put({ key, value });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch (e) {
        resolve();
      }
    });
  }

  // --- Full Backup Export & Import ---
  async exportBackup() {
    const [templates, hashtags, history, plants] = await Promise.all([
      this.getAllTemplates(),
      this.getAllHashtags(),
      this.getAllHistory(),
      this.getAllPlants()
    ]);

    let appState = {};
    if (this.db) {
      appState = await new Promise((resolve) => {
        try {
          const tx = this.db.transaction('appState', 'readonly');
          const req = tx.objectStore('appState').getAll();
          req.onsuccess = () => {
            const stateObj = {};
            (req.result || []).forEach(item => {
              stateObj[item.key] = item.value;
            });
            resolve(stateObj);
          };
          req.onerror = () => resolve({});
        } catch (e) {
          resolve({});
        }
      });
    }

    return {
      version: 2,
      appName: 'Instagram投稿メーカー',
      exportedAt: new Date().toISOString(),
      data: {
        templates,
        hashtags,
        history,
        plants,
        appState
      }
    };
  }

  async importBackup(backupJson) {
    if (!backupJson || typeof backupJson !== 'object') {
      throw new Error('無効なJSONファイル形式です。');
    }

    if (!backupJson.data || typeof backupJson.data !== 'object') {
      throw new Error('バックアップデータの形式が不正です（dataプロパティがありません）。');
    }

    const { templates, hashtags, history, plants, appState } = backupJson.data;

    if (!Array.isArray(templates) || !Array.isArray(hashtags)) {
      throw new Error('テンプレートまたはハッシュタグのデータ構造が不正です。');
    }

    if (!this.db) {
      throw new Error('データベースが利用できません。');
    }

    return new Promise((resolve, reject) => {
      try {
        const tx = this.db.transaction(['templates', 'hashtags', 'history', 'plants', 'appState'], 'readwrite');
        const tmplStore = tx.objectStore('templates');
        const tagStore = tx.objectStore('hashtags');
        const histStore = tx.objectStore('history');
        const plantStore = tx.objectStore('plants');
        const stateStore = tx.objectStore('appState');

        tmplStore.clear();
        tagStore.clear();
        histStore.clear();
        plantStore.clear();
        stateStore.clear();

        for (const tmpl of templates) {
          tmplStore.put(tmpl);
        }
        for (const tag of hashtags) {
          tagStore.put(tag);
        }
        if (Array.isArray(history)) {
          for (const item of history) {
            histStore.put(item);
          }
        }
        if (Array.isArray(plants)) {
          for (const plant of plants) {
            plantStore.put(plant);
          }
        }
        if (appState && typeof appState === 'object') {
          for (const [key, value] of Object.entries(appState)) {
            stateStore.put({ key, value });
          }
        }

        tx.oncomplete = () => resolve(true);
        tx.onerror = (e) => reject(e.target.error || new Error('復元トランザクションエラー'));
      } catch (err) {
        reject(err);
      }
    });
  }

  // --- Reset All Data ---
  async resetAllData() {
    if (!this.db) return;
    return new Promise((resolve) => {
      try {
        const tx = this.db.transaction(['templates', 'hashtags', 'history', 'plants', 'appState'], 'readwrite');
        tx.objectStore('templates').clear();
        tx.objectStore('hashtags').clear();
        tx.objectStore('history').clear();
        tx.objectStore('plants').clear();
        tx.objectStore('appState').clear();

        tx.oncomplete = async () => {
          await this._seedDefaultsDirectly();
          resolve();
        };
        tx.onerror = () => resolve();
      } catch (e) {
        resolve();
      }
    });
  }
}

// Global db instance
window.appDB = new AppDatabase();
