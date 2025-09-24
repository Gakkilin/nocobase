/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { DataSource } from './data-source';
import { SequelizeCollectionManager } from './sequelize-collection-manager';
import Database from '@nocobase/database';

type Introspector = {
  getCollections: () => Promise<string[]>;
};

export class SequelizeDataSource extends DataSource {
  createCollectionManager(options?: any) {
    // Support both the new options.collectionManager shape and legacy flat options.
    const cmOptions = options?.collectionManager ?? options ?? {};
    // Fallback dialect from data source type when not explicitly provided.
    if (!cmOptions.dialect && options?.type) {
      cmOptions.dialect = options.type;
    }
    return new SequelizeCollectionManager(cmOptions);
  }

  /**
   * Create a lightweight database introspector for listing tables/views.
   * This is used by the data-source-manager plugin to pre-check collection counts
   * and to provide the "all collections" list when adding/updating data sources.
   */
  createDatabaseIntrospector(db: Database): Introspector {
    const normalizeName = (t: any): string => {
      if (!t) return '';
      if (typeof t === 'string') return t;
      if (typeof t === 'object') {
        // Try common properties; fallback to concatenation if schema is provided
        const name = t.tableName || t.name || t.table || '';
        return name || '';
      }
      return String(t);
    };

    const EXCLUDED = new Set<string>([
      'SequelizeMeta',
      // SQLite internal table for autoincrement
      'sqlite_sequence',
    ]);

    return {
      async getCollections() {
        // Tables
        let tableNames: string[] = [];
        try {
          const rawTables = await db.sequelize.getQueryInterface().showAllTables();
          tableNames = Array.isArray(rawTables) ? rawTables.map(normalizeName).filter(Boolean) : [];
        } catch (e) {
          tableNames = [];
        }

        // Views
        let viewNames: string[] = [];
        try {
          const schema = (db.options as any)?.schema;
          const views: any[] = await db.queryInterface.listViews({ schema });
          viewNames = Array.isArray(views)
            ? views.map((v: any) => (typeof v === 'string' ? v : v?.name)).filter(Boolean)
            : [];
        } catch (e) {
          viewNames = [];
        }

        const all = [...tableNames, ...viewNames].filter((n) => n && !EXCLUDED.has(n));
        // Return unique, sorted names
        return Array.from(new Set(all)).sort((a, b) => a.localeCompare(b));
      },
    };
  }

  // Define/refresh collections from localData (or fetch from app.db when absent)
  async load(options: any = {}) {
    const cm = this.collectionManager as SequelizeCollectionManager;
    const app = this.dataSourceManager?.options?.app;
    const dsKey = this.name;

    let localData = options?.localData;

    // Fallback: fetch selected collections/fields from server DB if localData is not provided
    if (!localData && app?.db) {
      const filter: any = { dataSourceKey: dsKey };
      const cond = options?.condition;
      if (cond?.name?.$in) {
        filter.name = { $in: cond.name.$in };
      }

      const remoteCollections = await app.db.getRepository('dataSourcesCollections').find({ filter });
      const remoteFields = await app.db.getRepository('dataSourcesFields').find({ filter: { dataSourceKey: dsKey } });

      localData = {};
      for (const rc of remoteCollections) {
        const opts = rc.toJSON();
        localData[opts.name] = opts;
      }
      for (const rf of remoteFields) {
        const fo = rf.toJSON();
        const cn = fo.collectionName;
        if (!localData[cn]) {
          localData[cn] = { name: cn, fields: [] };
        }
        localData[cn].fields = localData[cn].fields || [];
        localData[cn].fields.push(fo);
      }
    }

    const collections: any[] = localData ? Object.values(localData) : [];

    const progress = { total: collections.length, loaded: 0 };
    this.emitLoadingProgress(progress);

    for (const c of collections) {
      const { name } = c;
      const merged = { ...c, introspected: true };

      if (!cm.hasCollection(name)) {
        cm.defineCollection(merged);
      } else {
        cm.extendCollection({ name }, merged);
      }

      progress.loaded += 1;
      this.emitLoadingProgress({ ...progress });
    }
  }
}
