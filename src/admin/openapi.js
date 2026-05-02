'use strict';

const fs = require('fs');
const path = require('path');
const YAML = require('yaml');
const swaggerUi = require('swagger-ui-express');
const logger = require('../utils/logger');

const SPEC_PATH = path.resolve(__dirname, '../../docs/openapi.yaml');

function loadSpec() {
  try {
    const raw = fs.readFileSync(SPEC_PATH, 'utf8');
    return YAML.parse(raw);
  } catch (err) {
    logger.warn({ err: err.message }, 'failed to load openapi spec');
    return null;
  }
}

function mountOpenApi(app, mountPath = '/api/docs') {
  const spec = loadSpec();
  if (!spec) return;

  // Raw spec endpoint (machine-readable, useful for codegen).
  app.get('/api/openapi.json', (_req, res) => res.json(spec));
  app.get('/api/openapi.yaml', (_req, res) => res.type('text/yaml').sendFile(SPEC_PATH));

  // Swagger UI for humans.
  app.use(mountPath, swaggerUi.serve, swaggerUi.setup(spec, {
    customSiteTitle: 'SEO-AI API',
    swaggerOptions: { persistAuthorization: true },
  }));
}

module.exports = { mountOpenApi };
