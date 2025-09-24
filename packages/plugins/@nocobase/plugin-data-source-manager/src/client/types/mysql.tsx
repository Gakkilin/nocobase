/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { SchemaComponent } from '@nocobase/client';
import { useTranslation } from 'react-i18next';
import { NAMESPACE } from '../locale';

// MySQL 数据源的设置表单组件
// 该组件会被通过 DataSourceSettingsForm.bind 传入以下参数：
// - CollectionsTableField: 一个工厂函数，返回用于加载与选择集合的组件与 schema 构造器
// - loadCollections: 加载集合的函数
// - from: 'create' | 'edit'
export function MySQLSettingsForm({ CollectionsTableField, loadCollections, from }) {
  const { t } = useTranslation();

  // 根据传入的工厂函数获取集合相关组件与 schema 构造器
  const { CollectionsTable, createCollectionsSchema, addAllCollectionsSchema, Text } = CollectionsTableField({
    t,
    NAMESPACE,
  });

  const schema = {
    type: 'object',
    properties: {
      key: {
        type: 'string',
        title: `{{t("Data source key", { ns: "${NAMESPACE}" })}}`,
        'x-decorator': 'FormItem',
        'x-component': 'Input',
        required: true,
      },
      displayName: {
        type: 'string',
        title: `{{t("Display name", { ns: "${NAMESPACE}" })}}`,
        'x-decorator': 'FormItem',
        'x-component': 'Input',
        required: true,
      },
      type: {
        type: 'string',
        'x-decorator': 'FormItem',
        'x-component': 'Input',
        'x-display': 'hidden',
      },
      options: {
        type: 'object',
        'x-decorator': 'FormItem',
        title: `{{t("Connection settings", { ns: "${NAMESPACE}" })}}`,
        properties: {
          host: {
            type: 'string',
            title: `{{t("Host", { ns: "${NAMESPACE}" })}}`,
            'x-decorator': 'FormItem',
            'x-component': 'Input',
            required: true,
          },
          port: {
            type: 'number',
            title: `{{t("Port", { ns: "${NAMESPACE}" })}}`,
            'x-decorator': 'FormItem',
            'x-component': 'Input',
            'x-component-props': {
              type: 'number',
            },
            required: true,
          },
          database: {
            type: 'string',
            title: `{{t("Database", { ns: "${NAMESPACE}" })}}`,
            'x-decorator': 'FormItem',
            'x-component': 'Input',
            required: true,
          },
          username: {
            type: 'string',
            title: `{{t("Username", { ns: "${NAMESPACE}" })}}`,
            'x-decorator': 'FormItem',
            'x-component': 'Input',
            required: true,
          },
          password: {
            type: 'string',
            title: `{{t("Password", { ns: "${NAMESPACE}" })}}`,
            'x-decorator': 'FormItem',
            'x-component': 'Password',
          },
          tablePrefix: {
            type: 'string',
            title: `{{t("Table prefix (optional)", { ns: "${NAMESPACE}" })}}`,
            'x-decorator': 'FormItem',
            'x-component': 'Input',
          },
        },
      },

      // 是否默认添加所有集合（在 CollectionsTable 中会读取该值）
      addAllCollections: addAllCollectionsSchema,

      // 集合选择与加载（使用 CollectionsTable 组件以及 createCollectionsSchema 生成 schema）
      collections: createCollectionsSchema(from, loadCollections),
    },
  };

  // 将 from 放入 Schema 作用域，避免表达式编译时出现未定义错误
  return <SchemaComponent schema={schema} components={{ CollectionsTable, Text }} scope={{ from }} />;
}

export default MySQLSettingsForm;
