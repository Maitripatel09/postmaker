// // // controllers/businessController.js
// // const mongoose = require('mongoose');
// // const Business = require('../models/Business');
// // const { User } = require('../models/User');

// // // =========================================================
// // // FIELDS ALLOWED WHEN CREATING / UPDATING A BUSINESS
// // // =========================================================
// // const allowedFields = [
// //   'businessName',
// //   'category',
// //   'mobile',
// //   'whatsapp',
// //   'email',
// //   'website',
// //   'address',
// //   'logo',
// //   'images',
// //   'social',
// // ];

// // // =========================================================
// // // HELPER: Clean and validate allowed business fields
// // // =========================================================
// // function cleanPayload(body = {}) {
// //   const result = {};

// //   for (const field of allowedFields) {
// //     if (Object.prototype.hasOwnProperty.call(body, field)) {
// //       result[field] = body[field];
// //     }
// //   }

// //   if (typeof result.businessName === 'string') {
// //     result.businessName = result.businessName.trim();
// //   }

// //   if (typeof result.category === 'string') {
// //     result.category = result.category.trim();
// //   }

// //   if (typeof result.mobile === 'string') {
// //     result.mobile = result.mobile.trim();
// //   }

// //   if (typeof result.whatsapp === 'string') {
// //     result.whatsapp = result.whatsapp.trim();
// //   }

// //   if (typeof result.email === 'string') {
// //     result.email = result.email.trim().toLowerCase();
// //   }

// //   if (typeof result.website === 'string') {
// //     result.website = result.website.trim();
// //   }

// //   if (typeof result.address === 'string') {
// //     result.address = result.address.trim();
// //   }

// //   return result;
// // }

// // // =========================================================
// // // HELPER: Validate MongoDB ObjectId
// // // =========================================================
// // function validId(id) {
// //   return mongoose.Types.ObjectId.isValid(id);
// // }

// // // =========================================================
// // // HELPER: Get userId from params, query, or body
// // // =========================================================
// // function getUserId(req) {
// //   return (
// //     req.params.userId ||
// //     req.query.userId ||
// //     (req.body && req.body.userId)
// //   );
// // }

// // // =========================================================
// // // HELPER: Validate userId
// // // =========================================================
// // function validUserId(userId) {
// //   return (
// //     typeof userId === 'string' &&
// //     mongoose.Types.ObjectId.isValid(userId)
// //   );
// // }

// // // =========================================================
// // // GET ALL BUSINESSES FOR A USER
// // // GET /api/business?userId=XXX
// // // =========================================================
// // exports.listBusinesses = async (req, res) => {
// //   try {
// //     const userId = getUserId(req);

// //     if (!validUserId(userId)) {
// //       return res.status(400).json({
// //         success: false,
// //         message: 'Valid userId is required',
// //       });
// //     }

// //     const businesses = await Business.find({ userId })
// //       .sort({ createdAt: -1 })
// //       .lean();

// //     return res.status(200).json({
// //       success: true,
// //       count: businesses.length,
// //       businesses,
// //     });
// //   } catch (error) {
// //     console.error('List businesses error:', error);

// //     return res.status(500).json({
// //       success: false,
// //       message: 'Could not load business profiles',
// //     });
// //   }
// // };

// // // =========================================================
// // // GET ONLY CATEGORY (used by Dashboard)
// // // GET /api/business/categories?userId=XXX
// // // Returns the most recent business's category
// // // =========================================================
// // exports.getBusinessCategory = async (req, res) => {
// //   try {
// //     const userId = getUserId(req);

// //     if (!validUserId(userId)) {
// //       return res.json({ category: '' });
// //     }

// //     const business = await Business.findOne({ userId })
// //       .sort({ createdAt: -1 })
// //       .select('category')
// //       .lean();

// //     if (!business) {
// //       return res.json({ category: '' });
// //     }

// //     return res.json({ category: business.category || '' });
// //   } catch (error) {
// //     console.error('getBusinessCategory error:', error);
// //     return res.status(500).json({ message: 'Server error', category: '' });
// //   }
// // };

// // // =========================================================
// // // GET SINGLE BUSINESS
// // // GET /api/business/:id?userId=XXX
// // // =========================================================
// // exports.getBusiness = async (req, res) => {
// //   try {
// //     const userId = getUserId(req);
// //     const { id } = req.params;

// //     if (!validUserId(userId)) {
// //       return res.status(400).json({
// //         success: false,
// //         message: 'Valid userId is required',
// //       });
// //     }

// //     if (!validId(id)) {
// //       return res.status(400).json({
// //         success: false,
// //         message: 'Invalid business ID',
// //       });
// //     }

// //     const business = await Business.findOne({
// //       _id: id,
// //       userId,
// //     }).lean();

// //     if (!business) {
// //       return res.status(404).json({
// //         success: false,
// //         message: 'Business profile not found',
// //       });
// //     }

// //     return res.status(200).json({
// //       success: true,
// //       business,
// //     });
// //   } catch (error) {
// //     console.error('Get business error:', error);

// //     return res.status(500).json({
// //       success: false,
// //       message: 'Could not load business profile',
// //     });
// //   }
// // };

// // // =========================================================
// // // CREATE OR UPDATE BUSINESS (UPSERT)
// // // POST /api/business
// // // Body: { userId, businessName, category, ... }
// // // Automatically copies the signup name from the User collection
// // // Prevents duplicate profiles by upserting on userId
// // // =========================================================
// // exports.createBusiness = async (req, res) => {
// //   try {
// //     const userId = getUserId(req);

// //     if (!validUserId(userId)) {
// //       return res.status(400).json({
// //         success: false,
// //         message: 'Valid userId is required in request body',
// //       });
// //     }

// //     // Find the user who signed up
// //     const user = await User.findById(userId).select('name');

// //     if (!user) {
// //       return res.status(404).json({
// //         success: false,
// //         message: 'User not found',
// //       });
// //     }

// //     // Read business details from the request
// //     const data = cleanPayload(req.body || {});

// //     if (
// //       typeof data.businessName !== 'string' ||
// //       !data.businessName.trim()
// //     ) {
// //       return res.status(400).json({
// //         success: false,
// //         message: 'businessName is required',
// //       });
// //     }

// //     // Upsert: create if not exists, otherwise update existing record
// //     const business = await Business.findOneAndUpdate(
// //       { userId: user._id },
// //       {
// //         $set: {
// //           ...data,
// //           name: user.name,
// //           userId: user._id,
// //         },
// //       },
// //       {
// //         new: true,
// //         upsert: true,
// //         setDefaultsOnInsert: true,
// //         runValidators: true,
// //       }
// //     );

// //     return res.status(200).json({
// //       success: true,
// //       message: 'Business profile saved successfully',
// //       business,
// //     });
// //   } catch (error) {
// //     console.error('Create business error:', error);

// //     if (error.name === 'ValidationError') {
// //       return res.status(400).json({
// //         success: false,
// //         message: error.message,
// //       });
// //     }

// //     return res.status(500).json({
// //       success: false,
// //       message: 'Could not save business profile',
// //     });
// //   }
// // };

// // // =========================================================
// // // UPDATE BUSINESS
// // // PUT /api/business/:id?userId=XXX
// // // =========================================================
// // exports.updateBusiness = async (req, res) => {
// //   try {
// //     const userId = getUserId(req);
// //     const { id } = req.params;

// //     if (!validUserId(userId)) {
// //       return res.status(400).json({
// //         success: false,
// //         message: 'Valid userId is required',
// //       });
// //     }

// //     if (!validId(id)) {
// //       return res.status(400).json({
// //         success: false,
// //         message: 'Invalid business ID',
// //       });
// //     }

// //     const data = cleanPayload(req.body || {});

// //     if (
// //       data.businessName !== undefined &&
// //       !data.businessName
// //     ) {
// //       return res.status(400).json({
// //         success: false,
// //         message: 'businessName cannot be empty',
// //       });
// //     }

// //     const business = await Business.findOneAndUpdate(
// //       {
// //         _id: id,
// //         userId,
// //       },
// //       {
// //         $set: data,
// //       },
// //       {
// //         new: true,
// //         runValidators: true,
// //       }
// //     );

// //     if (!business) {
// //       return res.status(404).json({
// //         success: false,
// //         message: 'Business profile not found',
// //       });
// //     }

// //     return res.status(200).json({
// //       success: true,
// //       message: 'Business profile updated successfully',
// //       business,
// //     });
// //   } catch (error) {
// //     console.error('Update business error:', error);

// //     if (error.name === 'ValidationError') {
// //       return res.status(400).json({
// //         success: false,
// //         message: error.message,
// //       });
// //     }

// //     return res.status(500).json({
// //       success: false,
// //       message: 'Could not update business profile',
// //     });
// //   }
// // };

// // // =========================================================
// // // DELETE BUSINESS
// // // DELETE /api/business/:id?userId=XXX
// // // =========================================================
// // exports.deleteBusiness = async (req, res) => {
// //   try {
// //     const userId = getUserId(req);
// //     const { id } = req.params;

// //     if (!validUserId(userId)) {
// //       return res.status(400).json({
// //         success: false,
// //         message: 'Valid userId is required',
// //       });
// //     }

// //     if (!validId(id)) {
// //       return res.status(400).json({
// //         success: false,
// //         message: 'Invalid business ID',
// //       });
// //     }

// //     const business = await Business.findOneAndDelete({
// //       _id: id,
// //       userId,
// //     });

// //     if (!business) {
// //       return res.status(404).json({
// //         success: false,
// //         message: 'Business profile not found',
// //       });
// //     }

// //     return res.status(200).json({
// //       success: true,
// //       message: 'Business profile deleted successfully',
// //     });
// //   } catch (error) {
// //     console.error('Delete business error:', error);

// //     return res.status(500).json({
// //       success: false,
// //       message: 'Could not delete business profile',
// //     });
// //   }
// // };



// const mongoose = require('mongoose');
// const Business = require('../models/Business');
// const { User } = require('../models/User');

// // =========================================================
// // FIELDS ALLOWED WHEN CREATING / UPDATING A BUSINESS
// // =========================================================
// const allowedFields = [
//   'businessName',
//   'category',
//   'mobile',
//   'whatsapp',
//   'email',
//   'website',
//   'address',
//   'logo',
//   'images',
//   'social',
// ];

// // =========================================================
// // HELPER: Clean and validate allowed business fields
// // =========================================================
// function cleanPayload(body = {}) {
//   const result = {};

//   for (const field of allowedFields) {
//     if (Object.prototype.hasOwnProperty.call(body, field)) {
//       result[field] = body[field];
//     }
//   }

//   if (typeof result.businessName === 'string') {
//     result.businessName = result.businessName.trim();
//   }

//   if (typeof result.category === 'string') {
//     result.category = result.category.trim();
//   }

//   if (typeof result.mobile === 'string') {
//     result.mobile = result.mobile.trim();
//   }

//   if (typeof result.whatsapp === 'string') {
//     result.whatsapp = result.whatsapp.trim();
//   }

//   if (typeof result.email === 'string') {
//     result.email = result.email.trim().toLowerCase();
//   }

//   if (typeof result.website === 'string') {
//     result.website = result.website.trim();
//   }

//   if (typeof result.address === 'string') {
//     result.address = result.address.trim();
//   }

//   return result;
// }

// // =========================================================
// // HELPER: Validate MongoDB ObjectId
// // =========================================================
// function validId(id) {
//   return mongoose.Types.ObjectId.isValid(id);
// }

// // =========================================================
// // HELPER: Get userId from params, query, or body
// // =========================================================
// function getUserId(req) {
//   return (
//     req.params.userId ||
//     req.query.userId ||
//     (req.body && req.body.userId)
//   );
// }

// // =========================================================
// // HELPER: Validate userId
// // =========================================================
// function validUserId(userId) {
//   return (
//     typeof userId === 'string' &&
//     mongoose.Types.ObjectId.isValid(userId)
//   );
// }

// // =========================================================
// // GET ALL BUSINESSES FOR A USER
// // GET /api/business?userId=XXX
// // =========================================================
// exports.listBusinesses = async (req, res) => {
//   try {
//     const userId = getUserId(req);

//     if (!validUserId(userId)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Valid userId is required',
//       });
//     }

//     const businesses = await Business.find({ userId })
//       .sort({ createdAt: -1 })
//       .lean();

//     return res.status(200).json({
//       success: true,
//       count: businesses.length,
//       businesses,
//     });
//   } catch (error) {
//     console.error('List businesses error:', error);

//     return res.status(500).json({
//       success: false,
//       message: 'Could not load business profiles',
//     });
//   }
// };

// // =========================================================
// // GET ONLY CATEGORY (used by Dashboard)
// // GET /api/business/categories?userId=XXX
// // Returns the most recent business's category
// // =========================================================
// exports.getBusinessCategory = async (req, res) => {
//   try {
//     const userId = getUserId(req);

//     if (!validUserId(userId)) {
//       return res.json({ category: '' });
//     }

//     const business = await Business.findOne({ userId })
//       .sort({ createdAt: -1 })
//       .select('category')
//       .lean();

//     if (!business) {
//       return res.json({ category: '' });
//     }

//     return res.json({
//       category: business.category || '',
//     });
//   } catch (error) {
//     console.error('getBusinessCategory error:', error);

//     return res.status(500).json({
//       message: 'Server error',
//       category: '',
//     });
//   }
// };

// // =========================================================
// // GET SINGLE BUSINESS
// // GET /api/business/:id?userId=XXX
// // =========================================================
// exports.getBusiness = async (req, res) => {
//   try {
//     const userId = getUserId(req);
//     const { id } = req.params;

//     if (!validUserId(userId)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Valid userId is required',
//       });
//     }

//     if (!validId(id)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Invalid business ID',
//       });
//     }

//     const business = await Business.findOne({
//       _id: id,
//       userId,
//     }).lean();

//     if (!business) {
//       return res.status(404).json({
//         success: false,
//         message: 'Business profile not found',
//       });
//     }

//     return res.status(200).json({
//       success: true,
//       business,
//     });
//   } catch (error) {
//     console.error('Get business error:', error);

//     return res.status(500).json({
//       success: false,
//       message: 'Could not load business profile',
//     });
//   }
// };

// // =========================================================
// // CREATE A NEW BUSINESS DOCUMENT
// // POST /api/business
// // Body: { userId, businessName, category, ... }
// // Every business is stored as a separate document.
// // =========================================================
// exports.createBusiness = async (req, res) => {
//   try {
//     const userId = getUserId(req);

//     if (!validUserId(userId)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Valid userId is required in request body',
//       });
//     }

//     // Find the user
//     const user = await User.findById(userId).select('name');

//     if (!user) {
//       return res.status(404).json({
//         success: false,
//         message: 'User not found',
//       });
//     }

//     // Read business details from request
//     const data = cleanPayload(req.body || {});

//     if (
//       typeof data.businessName !== 'string' ||
//       !data.businessName.trim()
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: 'businessName is required',
//       });
//     }

//     // IMPORTANT:
//     // Always create a NEW document.
//     // Do not use findOneAndUpdate with userId alone.
//     const business = await Business.create({
//       ...data,
//       name: user.name,
//       userId: user._id,
//     });

//     return res.status(201).json({
//       success: true,
//       message: 'Business profile created successfully',
//       business,
//     });
//   } catch (error) {
//     console.error('Create business error:', error);

//     if (error.name === 'ValidationError') {
//       return res.status(400).json({
//         success: false,
//         message: error.message,
//       });
//     }

//     return res.status(500).json({
//       success: false,
//       message: 'Could not save business profile',
//     });
//   }
// };

// // =========================================================
// // UPDATE BUSINESS
// // PUT /api/business/:id?userId=XXX
// // =========================================================
// exports.updateBusiness = async (req, res) => {
//   try {
//     const userId = getUserId(req);
//     const { id } = req.params;

//     if (!validUserId(userId)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Valid userId is required',
//       });
//     }

//     if (!validId(id)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Invalid business ID',
//       });
//     }

//     const data = cleanPayload(req.body || {});

//     if (
//       data.businessName !== undefined &&
//       !data.businessName
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: 'businessName cannot be empty',
//       });
//     }

//     // Update only the selected business of this user
//     const business = await Business.findOneAndUpdate(
//       {
//         _id: id,
//         userId,
//       },
//       {
//         $set: data,
//       },
//       {
//         new: true,
//         runValidators: true,
//       }
//     );

//     if (!business) {
//       return res.status(404).json({
//         success: false,
//         message: 'Business profile not found',
//       });
//     }

//     return res.status(200).json({
//       success: true,
//       message: 'Business profile updated successfully',
//       business,
//     });
//   } catch (error) {
//     console.error('Update business error:', error);

//     if (error.name === 'ValidationError') {
//       return res.status(400).json({
//         success: false,
//         message: error.message,
//       });
//     }

//     return res.status(500).json({
//       success: false,
//       message: 'Could not update business profile',
//     });
//   }
// };

// // =========================================================
// // DELETE BUSINESS
// // DELETE /api/business/:id?userId=XXX
// // =========================================================
// exports.deleteBusiness = async (req, res) => {
//   try {
//     const userId = getUserId(req);
//     const { id } = req.params;

//     if (!validUserId(userId)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Valid userId is required',
//       });
//     }

//     if (!validId(id)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Invalid business ID',
//       });
//     }

//     // Delete only the selected business of this user
//     const business = await Business.findOneAndDelete({
//       _id: id,
//       userId,
//     });

//     if (!business) {
//       return res.status(404).json({
//         success: false,
//         message: 'Business profile not found',
//       });
//     }

//     return res.status(200).json({
//       success: true,
//       message: 'Business profile deleted successfully',
//     });
//   } catch (error) {
//     console.error('Delete business error:', error);

//     return res.status(500).json({
//       success: false,
//       message: 'Could not delete business profile',
//     });
//   }
  
// };



const mongoose = require('mongoose');
const Business = require('../models/Business');
const { User } = require('../models/User');

// =========================================================
// FIELDS ALLOWED WHEN CREATING / UPDATING A BUSINESS
// =========================================================
const allowedFields = [
  'name',
  'businessName',
  'tagline',
  'category',
  'mobile',
  'whatsapp',
  'email',
  'website',
  'address',
  'logo',
  'lightLogo',
  'darkLogo',
  'lightWatermark',
  'darkWatermark',
  'images',
  'social',
];

// =========================================================
// HELPER: Clean and validate allowed business fields
// =========================================================
function cleanPayload(body = {}) {
  const result = {};

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      result[field] = body[field];
    }
  }

  if (typeof result.businessName === 'string') {
    result.businessName = result.businessName.trim();
  }

  if (typeof result.tagline === 'string') {
    result.tagline = result.tagline.trim();
  }

  if (typeof result.category === 'string') {
    result.category = result.category.trim();
  }

  if (typeof result.mobile === 'string') {
    result.mobile = result.mobile.trim();
  }

  if (typeof result.whatsapp === 'string') {
    result.whatsapp = result.whatsapp.trim();
  }

  if (typeof result.email === 'string') {
    result.email = result.email.trim().toLowerCase();
  }

  if (typeof result.website === 'string') {
    result.website = result.website.trim();
  }

  if (typeof result.address === 'string') {
    result.address = result.address.trim();
  }

  return result;
}

// =========================================================
// HELPER: Validate MongoDB ObjectId
// =========================================================
function validId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// =========================================================
// HELPER: Get userId from params, query, or body
// =========================================================
function getUserId(req) {
  return (
    req.params.userId ||
    req.query.userId ||
    (req.body && req.body.userId)
  );
}

// =========================================================
// HELPER: Validate userId
// =========================================================
function validUserId(userId) {
  return (
    typeof userId === 'string' &&
    mongoose.Types.ObjectId.isValid(userId)
  );
}

// =========================================================
// GET ALL BUSINESSES FOR A USER
// GET /business?userId=XXX
// =========================================================
exports.listBusinesses = async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!validUserId(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid userId is required',
      });
    }

    const businesses = await Business.find({ userId })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: businesses.length,
      businesses,
    });
  } catch (error) {
    console.error('List businesses error:', error);

    return res.status(500).json({
      success: false,
      message: 'Could not load business profiles',
    });
  }
};

// =========================================================
// DEV ONLY: GET ALL BUSINESSES (every user)
// GET /business/all
// Production ma remove karo ya admin protect karo.
// =========================================================
exports.listAllBusinesses = async (req, res) => {
  try {
    const businesses = await Business.find({})
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: businesses.length,
      businesses,
    });
  } catch (error) {
    console.error('List all businesses error:', error);

    return res.status(500).json({
      success: false,
      message: 'Could not load business profiles',
    });
  }
};

// =========================================================
// GET ONLY CATEGORY (used by Dashboard)
// GET /business/categories?userId=XXX
// Returns the most recent business's category
// =========================================================
exports.getBusinessCategory = async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!validUserId(userId)) {
      return res.json({ category: '' });
    }

    const business = await Business.findOne({ userId })
      .sort({ createdAt: -1 })
      .select('category')
      .lean();

    if (!business) {
      return res.json({ category: '' });
    }

    return res.json({
      category: business.category || '',
    });
  } catch (error) {
    console.error('getBusinessCategory error:', error);

    return res.status(500).json({
      message: 'Server error',
      category: '',
    });
  }
};

// =========================================================
// GET SINGLE BUSINESS
// GET /business/:id?userId=XXX
// =========================================================
exports.getBusiness = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    if (!validUserId(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid userId is required',
      });
    }

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid business ID',
      });
    }

    const business = await Business.findOne({
      _id: id,
      userId,
    }).lean();

    if (!business) {
      return res.status(404).json({
        success: false,
        message: 'Business profile not found',
      });
    }

    return res.status(200).json({
      success: true,
      business,
    });
  } catch (error) {
    console.error('Get business error:', error);

    return res.status(500).json({
      success: false,
      message: 'Could not load business profile',
    });
  }
};

// =========================================================
// CREATE A NEW BUSINESS DOCUMENT
// POST /business
// Body: { userId, businessName, category, ... }
// Every business is stored as a separate document.
// =========================================================
exports.createBusiness = async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!validUserId(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid userId is required in request body',
      });
    }

    // Find the user
    const user = await User.findById(userId).select('name');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Read business details from request
    const data = cleanPayload(req.body || {});

    if (
      typeof data.businessName !== 'string' ||
      !data.businessName.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'businessName is required',
      });
    }

    // IMPORTANT:
    // Always create a NEW document.
    // Do not use findOneAndUpdate with userId alone.
    const business = await Business.create({
      ...data,
      name: user.name,
      userId: user._id,
    });

    return res.status(201).json({
      success: true,
      message: 'Business profile created successfully',
      business,
    });
  } catch (error) {
    console.error('Create business error:', error);

    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Could not save business profile',
    });
  }
};

// =========================================================
// UPDATE BUSINESS
// PUT /business/:id?userId=XXX
// =========================================================
exports.updateBusiness = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    if (!validUserId(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid userId is required',
      });
    }

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid business ID',
      });
    }

    const data = cleanPayload(req.body || {});

    if (
      data.businessName !== undefined &&
      !data.businessName
    ) {
      return res.status(400).json({
        success: false,
        message: 'businessName cannot be empty',
      });
    }

    // Update only the selected business of this user
    const business = await Business.findOneAndUpdate(
      {
        _id: id,
        userId,
      },
      {
        $set: data,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!business) {
      return res.status(404).json({
        success: false,
        message: 'Business profile not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Business profile updated successfully',
      business,
    });
  } catch (error) {
    console.error('Update business error:', error);

    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Could not update business profile',
    });
  }
};

// =========================================================
// DELETE BUSINESS
// DELETE /business/:id?userId=XXX
// =========================================================
exports.deleteBusiness = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    if (!validUserId(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid userId is required',
      });
    }

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid business ID',
      });
    }

    // Delete only the selected business of this user
    const business = await Business.findOneAndDelete({
      _id: id,
      userId,
    });

    if (!business) {
      return res.status(404).json({
        success: false,
        message: 'Business profile not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Business profile deleted successfully',
    });
  } catch (error) {
    console.error('Delete business error:', error);

    return res.status(500).json({
      success: false,
      message: 'Could not delete business profile',
    });
  }
};