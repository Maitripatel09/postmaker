jest.mock('./api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
  },
}));

import API from './api';
import { fetchAllTemplates } from './templates';

describe('fetchAllTemplates', () => {
  const apiGet = jest.mocked(API.get);

  beforeEach(() => {
    apiGet.mockReset();
  });

  it('fetches every backend page before returning templates', async () => {
    apiGet
      .mockResolvedValueOnce({
        data: {
          templates: [{ _id: 'first', title: 'First', category: 'Business' }],
          total: 567,
          page: 1,
          totalPages: 2,
        },
      } as never)
      .mockResolvedValueOnce({
        data: {
          templates: [{ _id: 'last', title: 'Last', category: 'Business' }],
          total: 567,
          page: 2,
          totalPages: 2,
        },
      } as never);

    const templates = await fetchAllTemplates({ language: 'en' });

    expect(templates.map(template => template._id)).toEqual(['first', 'last']);
    expect(apiGet).toHaveBeenNthCalledWith(1, '/api/templates', {
      params: { language: 'en', page: 1, limit: 500 },
    });
    expect(apiGet).toHaveBeenNthCalledWith(2, '/api/templates', {
      params: { language: 'en', page: 2, limit: 500 },
    });
  });
});
