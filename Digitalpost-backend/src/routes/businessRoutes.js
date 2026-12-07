// // const express = require('express');
// // const router = express.Router();
// // const controller = require('../controllers/businessController');

// // // Business APIs without authentication middleware.
// // router.get('/', controller.listBusinesses);
// // router.post('/', controller.createBusiness);
// // router.get('/:id', controller.getBusiness);
// // router.put('/:id', controller.updateBusiness);
// // router.delete('/:id', controller.deleteBusiness);

// // module.exports = router;



// const express = require('express');
// const router = express.Router();

// const {
//   listBusinesses,
//   getBusiness,
//   createBusiness,
//   updateBusiness,
//   deleteBusiness,
//   getBusinessCategory,
// } = require('../controllers/businessController');

// router.get('/', listBusinesses);
// router.post('/', createBusiness);
// router.get('/:id', getBusiness);
// router.put('/:id', updateBusiness);
// router.delete('/:id', deleteBusiness);
// router.get('/categories', getBusinessCategory);

// module.exports = router;




const express = require('express');
const router = express.Router();

const {
  listBusinesses,
  getBusiness,
  createBusiness,
  updateBusiness,
  deleteBusiness,
  getBusinessCategory,
  listAllBusinesses,
} = require('../controllers/businessController');

// Route order mahatvanu chhe: /all ane /categories ne /:id ni upar rakho
router.get('/', listBusinesses);
router.post('/', createBusiness);
router.get('/all', listAllBusinesses);
router.get('/categories', getBusinessCategory);
router.get('/:id', getBusiness);
router.put('/:id', updateBusiness);
router.delete('/:id', deleteBusiness);

module.exports = router;