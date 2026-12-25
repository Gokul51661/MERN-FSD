const mongoose = require('mongoose');

const LOAN_TYPES = ['HOME', 'PERSONAL', 'EDUCATION', 'VEHICLE'];
const REQUEST_STATUSES = [
  'DRAFT',
  'PENDING',
  'APPROVED',
  'REJECTED',
  'CANCELLED',
];

const requestSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
    },
    loanType: {
      type: String,
      required: [true, 'Loan type is required'],
      enum: {
        values: LOAN_TYPES,
        message: 'Loan type must be HOME, PERSONAL, EDUCATION, or VEHICLE',
      },
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [10000, 'Amount must be at least 10000'],
      max: [10000000, 'Amount must not exceed 10000000'],
    },
    tenureMonths: {
      type: Number,
      required: [true, 'Tenure is required'],
      min: [6, 'Tenure must be at least 6 months'],
      max: [360, 'Tenure must not exceed 360 months'],
      validate: {
        validator: Number.isInteger,
        message: 'Tenure must be a whole number of months',
      },
    },
    purpose: {
      type: String,
      required: [true, 'Purpose is required'],
      trim: true,
      minlength: [10, 'Purpose must be at least 10 characters'],
      maxlength: [200, 'Purpose must not exceed 200 characters'],
    },
    status: {
      type: String,
      enum: {
        values: REQUEST_STATUSES,
        message: 'Invalid request status',
      },
      default: 'DRAFT',
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    remarks: {
      type: String,
      trim: true,
      maxlength: [300, 'Remarks must not exceed 300 characters'],
      default: '',
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Request', requestSchema);
module.exports.LOAN_TYPES = LOAN_TYPES;
module.exports.REQUEST_STATUSES = REQUEST_STATUSES;
