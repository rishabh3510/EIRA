const express = require('express');
const {
  getJournalEntries,
  getJournalEntry,
  createJournalEntry,
  updateJournalEntry,
  deleteJournalEntry,
  getMoodStats,
  getJournalPrompts,
  shareWithCounselor,
  exportJournal
} = require('../controllers/journalController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(protect);

// Journal CRUD operations
router.route('/')
  .get(getJournalEntries)
  .post(createJournalEntry);

router.route('/:id')
  .get(getJournalEntry)
  .put(updateJournalEntry)
  .delete(deleteJournalEntry);

// Additional journal features
router.get('/stats/mood', getMoodStats);
router.get('/prompts', getJournalPrompts);
router.put('/:id/share', shareWithCounselor);
router.get('/export/pdf', exportJournal);

module.exports = router;
