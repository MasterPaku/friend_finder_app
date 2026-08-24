jest.mock('../models/activity', () => ({ find: jest.fn(), countDocuments: jest.fn() }));
const Activity = require('../models/activity');
const { getUserActivities } = require('../controllers/activity-controller');

const mockRes = () => ({ status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() });

describe('getUserActivities', () => {
  beforeEach(() => jest.clearAllMocks());

  test('400 when userId missing', async () => {
    const req = { params: {}, query: {} };
    const res = mockRes();
    await getUserActivities(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: "Missing userID" });
  });

  test('applies filter + pagination + sorting', async () => {
    const req = { params: { userId: 'u1' }, query: { page: '2', limit: '3' } };
    const res = mockRes();

    const chain = {
      populate: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue([{ _id: 'a1' }]),
    };
    Activity.find.mockReturnValue(chain);
    Activity.countDocuments.mockResolvedValue(7);

    await getUserActivities(req, res);

    expect(Activity.find).toHaveBeenCalledWith({
      $or: [{ createdBy: 'u1' }, { participants: 'u1' }]
    });
    expect(chain.sort).toHaveBeenCalledWith({ startDate: 1, startTime: 1 });
    expect(chain.skip).toHaveBeenCalledWith(3); // (2-1)*3
    expect(chain.limit).toHaveBeenCalledWith(3);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      pagination: expect.objectContaining({
        currentPage: 2,
        totalPages: Math.ceil(7/3),
        itemsPerPage: 3
      })
    }));
  });
});
