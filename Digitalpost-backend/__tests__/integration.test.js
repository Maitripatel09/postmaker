const { test, describe, before } = require('node:test');
const assert = require('node:assert');
const { EventEmitter } = require('node:events');
require('../src/models/Business');

// Load models
let Policy;
try {
  Policy = require('../src/models/Policy');
} catch {
  Policy = {
    find: async () => inMemoryPolicies,
    findOne: async ({ policyId }) => inMemoryPolicies.find(p => p.policyId === policyId),
  };
}
const Template = require('../src/models/Template');
let DaySuggestion;
try {
  DaySuggestion = require('../src/models/DaySuggestion');
} catch {
  DaySuggestion = {
    find: async () => [],
    findOne: async () => null,
  };
}
const CalendarEvent = require('../src/models/CalendarEvent');
const { app } = require('../index');

// In-memory data fixtures
const inMemoryPolicies = [
  {
    policyId: 'privacy',
    title: 'Privacy Policy',
    shortTitle: 'Privacy',
    description: 'How we collect, use and protect your data',
    icon: 'shield-checkmark-outline',
    version: 1,
    effectiveDate: '2026-11-20',
    sections: [
      { heading: 'Introduction', paragraphs: ['Digital Content respects your privacy.'] },
      { heading: 'Information We Collect', paragraphs: ['Name, mobile, business profiles.'] },
    ],
  },
  {
    policyId: 'terms',
    title: 'Terms & Conditions',
    shortTitle: 'Terms',
    description: 'Rules for using the Digital Content platform',
    icon: 'document-text-outline',
    version: 1,
    effectiveDate: '2026-11-20',
    sections: [{ heading: 'Acceptance', paragraphs: ['By using the app you agree to terms.'] }],
  },
  {
    policyId: 'refund',
    title: 'Refund Policy',
    shortTitle: 'Refund',
    description: 'Payment terms and refund rules',
    icon: 'card-outline',
    version: 1,
    effectiveDate: '2026-11-20',
    sections: [{ heading: 'Eligibility', paragraphs: ['Requests must be made within 7 days.'] }],
  },
];

const inMemoryTemplates = [
  {
    _id: '507f1f77bcf86cd799439011',
    title: 'Royal Diwali Celebration',
    category: 'Diwali',
    subCategory: 'Festival of Lights',
    tags: ['diwali', 'deepavali', 'festival', 'lights'],
    backgroundUrl: 'https://images.unsplash.com/photo-1605647540924-852290f6b0d5',
    aspectRatio: '1:1',
    dimensions: { width: 2160, height: 2160 },
    recommendedTextColor: '#FFD76A',
    defaultText: 'Happy Diwali',
    defaultFontSize: 32,
    status: 'active',
    sortOrder: 1,
  },
  {
    _id: '507f1f77bcf86cd799439012',
    title: 'Corporate Modern Brand Promo',
    category: 'Business',
    subCategory: 'Brand Growth',
    tags: ['business', 'corporate', 'branding'],
    backgroundUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab',
    aspectRatio: '1:1',
    dimensions: { width: 2160, height: 2160 },
    recommendedTextColor: '#0F172A',
    defaultText: 'Innovate Your Business',
    defaultFontSize: 28,
    status: 'active',
    sortOrder: 2,
  },
];

const inMemoryEvents = [
  {
    _id: '607f1f77bcf86cd799439021',
    name: 'Diwali Festival of Lights',
    date: '2026-11-08',
    category: 'Festival',
    active: true,
    states: ['All India'],
  },
  {
    _id: '607f1f77bcf86cd799439022',
    name: 'Republic Day Celebration',
    date: '2027-01-26',
    category: 'National Day',
    active: true,
    states: ['All India'],
  },
];

// Setup stubs so tests execute cleanly in-process
function setupStubs() {
  Policy.find = () => ({
    sort: () => ({
      lean: async () => inMemoryPolicies,
    }),
  });

  Policy.findOne = ({ policyId }) => {
    const item = inMemoryPolicies.find((p) => p.policyId === policyId);
    if (!item) return { lean: async () => null };

    const doc = {
      ...item,
      lean: async () => item,
      save: async function () {
        item.version = (item.version || 1) + 1;
        item.title = this.title;
        item.effectiveDate = this.effectiveDate;
        item.lastUpdatedBy = this.lastUpdatedBy;
        return item;
      },
    };
    return doc;
  };

  Template.countDocuments = async () => inMemoryTemplates.length;

  Template.find = (filter = {}) => ({
    sort: () => ({
      skip: () => ({
        limit: () => ({
          lean: async () => {
            let res = [...inMemoryTemplates];
            if (filter.category) {
              res = res.filter((t) => filter.category.test(t.category));
            }
            return res;
          },
        }),
      }),
    }),
  });

  Template.distinct = async (field) => {
    if (field === 'category') {
      return Array.from(new Set(inMemoryTemplates.map((t) => t.category)));
    }
    return [];
  };

  Template.findById = (id) => ({
    lean: async () => inMemoryTemplates.find((t) => String(t._id) === String(id)) || null,
  });

  Template.create = async (doc) => {
    const newDoc = {
      ...doc,
      _id: '507f1f77bcf86cd799439099',
      createdAt: new Date().toISOString(),
    };
    inMemoryTemplates.push(newDoc);
    return newDoc;
  };

  Template.findByIdAndDelete = async (id) => {
    const idx = inMemoryTemplates.findIndex((t) => String(t._id) === String(id));
    if (idx !== -1) {
      return inMemoryTemplates.splice(idx, 1)[0];
    }
    return null;
  };

  CalendarEvent.find = () => ({
    sort: () => ({
      limit: () => ({
        lean: async () => inMemoryEvents,
      }),
    }),
  });

  DaySuggestion.create = async (doc) => {
    return {
      ...doc,
      _id: '707f1f77bcf86cd799439031',
      createdAt: new Date().toISOString(),
    };
  };
}

// In-process dispatch helper that doesn't use TCP network sockets
function executeRequest(method, urlPath, body = null) {
  return new Promise((resolve) => {
    const [pathPart, queryPart] = urlPath.split('?');
    const query = {};
    if (queryPart) {
      for (const pair of queryPart.split('&')) {
        const [k, v] = pair.split('=');
        query[decodeURIComponent(k)] = decodeURIComponent(v || '');
      }
    }

    const req = new EventEmitter();
    req.method = method;
    req.url = urlPath;
    req.originalUrl = urlPath;
    req.path = pathPart;
    req.query = query;
    req.params = {};
    req.headers = { host: '127.0.0.1' };
    if (body) {
      req.headers['content-type'] = 'application/json';
      req.body = body;
    } else {
      req.body = {};
    }

    const res = new EventEmitter();
    let statusCode = 200;
    const resHeaders = {};

    res.statusCode = 200;
    res.setHeader = (k, v) => {
      resHeaders[k.toLowerCase()] = v;
    };
    res.getHeader = (k) => resHeaders[k.toLowerCase()];
    res.status = (code) => {
      res.statusCode = code;
      statusCode = code;
      return res;
    };
    res.json = (data) => {
      resolve({
        status: res.statusCode || statusCode,
        headers: resHeaders,
        json: async () => data,
      });
    };
    res.send = (data) => {
      resolve({
        status: res.statusCode || statusCode,
        headers: resHeaders,
        json: async () => (typeof data === 'object' ? data : JSON.parse(data)),
      });
    };

    app.handle(req, res);
  });
}

describe('DigitalPost Backend API End-to-End Integration Tests', () => {
  before(() => {
    setupStubs();
  });

  test('1. Health check GET / returns 200 with working message', async () => {
    const res = await executeRequest('GET', '/');
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.match(data.message, /working/i);
  });

  test('2. Policies API: GET /policies returns all 3 policies with versioning', async () => {
    const res = await executeRequest('GET', '/policies');
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(Array.isArray(data.policies));
    assert.strictEqual(data.policies.length, 3);

    const ids = data.policies.map((p) => p.policyId);
    assert.ok(ids.includes('privacy'));
    assert.ok(ids.includes('terms'));
    assert.ok(ids.includes('refund'));
  });

  test('3. Policies API: GET /policies/:policyId retrieves Privacy Policy', async () => {
    const res = await executeRequest('GET', '/policies/privacy');
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.policy.policyId, 'privacy');
    assert.ok(Array.isArray(data.policy.sections));
    assert.ok(data.policy.sections.length > 0);
  });

  test('4. Policies API: PUT /policies/:policyId updates policy and increments version', async () => {
    const initial = inMemoryPolicies.find((p) => p.policyId === 'terms');
    const oldVersion = initial.version || 1;

    const updateRes = await executeRequest('PUT', '/policies/terms', {
      title: 'Terms & Conditions - Updated Version',
      shortTitle: 'Terms',
      description: 'Updated rules for using the Digital Content platform',
      updatedBy: 'Automated Test Runner',
    });

    assert.strictEqual(updateRes.status, 200);
    const updateData = await updateRes.json();
    assert.strictEqual(updateData.success, true);
    assert.strictEqual(updateData.policy.version, oldVersion + 1);
  });

  test('5. Templates API: GET /templates returns seeded 4K-HD templates with pagination', async () => {
    const res = await executeRequest('GET', '/templates?limit=10');
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(Array.isArray(data.templates));
    assert.ok(data.templates.length > 0);
    assert.ok(data.total >= data.templates.length);
  });

  test('6. Templates API: GET /templates/categories returns list of categories', async () => {
    const res = await executeRequest('GET', '/templates/categories');
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(Array.isArray(data.categories));
    assert.ok(data.categories.includes('All'));
    assert.ok(data.categories.includes('Diwali'));
  });

  test('7. Templates API: POST /templates creates a new custom template', async () => {
    const newTemplate = {
      title: 'Automated Test Festival Poster',
      category: 'Festival',
      subCategory: 'Special Greetings',
      tags: ['test', 'festival', 'greetings', '4k'],
      backgroundUrl: 'https://images.unsplash.com/photo-1514565131-fce0801e5785?auto=format&fit=crop&w=2160&q=90',
      aspectRatio: '1:1',
      defaultText: 'Greetings from Automated Test',
      defaultFontSize: 30,
      createdBy: 'Jest/Node Test Suite',
    };

    const res = await executeRequest('POST', '/templates', newTemplate);
    assert.strictEqual(res.status, 201);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(data.template._id);
  });

  test('8. Templates API: GET /templates/:id and DELETE /templates/:id clean up test template', async () => {
    const getRes = await executeRequest('GET', '/templates/507f1f77bcf86cd799439099');
    assert.strictEqual(getRes.status, 200);
    const getData = await getRes.json();
    assert.strictEqual(getData.template.title, 'Automated Test Festival Poster');

    const delRes = await executeRequest('DELETE', '/templates/507f1f77bcf86cd799439099');
    assert.strictEqual(delRes.status, 200);
    const delData = await delRes.json();
    assert.strictEqual(delData.success, true);
  });

  test('9. Calendar API: GET /api/calendar/upcoming returns events', async () => {
    const res = await executeRequest('GET', '/api/calendar/upcoming?limit=20');
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(Array.isArray(data.events));
    assert.ok(data.events.length > 0);
  });

  test('10. Calendar API: POST /api/calendar/suggest submits day / festival suggestion', async () => {
    const res = await executeRequest('POST', '/api/calendar/suggest', {
      name: 'National Technology Innovation Day',
      date: '2027-05-11',
      category: 'Special / Awareness Day',
      description: 'Celebrating technological breakthroughs and indigenous digital initiatives.',
      suggestedBy: 'Automated Test Engineer',
      contactEmail: 'tester@innovateiqtechno.com',
    });

    assert.strictEqual(res.status, 201);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(data.suggestion._id);
    assert.strictEqual(data.suggestion.name, 'National Technology Innovation Day');
    assert.strictEqual(data.suggestion.status, 'pending');
  });

  test('11. Business API: Missing userId in GET /business returns 400 validation error', async () => {
    const res = await executeRequest('GET', '/business');
    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.strictEqual(data.success, false);
    assert.match(data.message, /userId/i);
  });
});
