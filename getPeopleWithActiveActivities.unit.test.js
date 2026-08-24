jest.mock('../models/activity', () => ({ aggregate: jest.fn() }));
jest.mock('../models/user', () => ({ collection: { name: 'users' } }));
const Activity = require('../models/activity');
const { getPeopleWithActiveActivities } = require('../controllers/user-controller');

const mockRes = () => ({ status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() });

describe('getPeopleWithActiveActivities', () => {
  beforeEach(() => jest.clearAllMocks());

  test('default paging + mapping', async () => {
    const req = { query: {} };
    const res = mockRes();

    Activity.aggregate.mockResolvedValue([{
      data: [{ user: { _id: 'u1', name: 'Kerry', surname: 'G', email: 'k@x' }, activityCount: 3 }],
      total: [{ count: 6 }]
    }]);

    await getPeopleWithActiveActivities(req, res);

    const pipeline = Activity.aggregate.mock.calls[0][0];
    expect(pipeline[0]).toEqual({ $match: { status: "active" } });

    expect(res.json).toHaveBeenCalledWith({
      people: [expect.objectContaining({ _id: 'u1', name: 'Kerry', email: 'k@x', activityCount: 3 })],
      pagination: { currentPage: 1, totalPages: Math.ceil(6/12), totalItems: 6, itemsPerPage: 12 }
    });
  });

  test('category filter applied', async () => {
    const req = { query: { category: 'sports', page: '2', limit: '5' } };
    const res = mockRes();

    Activity.aggregate.mockResolvedValue([{ data: [], total: [{ count: 10 }] }]);

    await getPeopleWithActiveActivities(req, res);

    const pipeline = Activity.aggregate.mock.calls[0][0];
    expect(pipeline[0]).toEqual({ $match: { status: "active", category: "sports" } });

    expect(res.json).toHaveBeenCalledWith({
      people: [],
      pagination: { currentPage: 2, totalPages: Math.ceil(10/5), totalItems: 10, itemsPerPage: 5 }
    });
  });
});
