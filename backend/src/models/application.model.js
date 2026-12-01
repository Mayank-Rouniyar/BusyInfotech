
import mongoose from "mongoose"
const applicationSchema = new mongoose.Schema(
  {
    candidateName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    source: {
      type: String,
      default: "Other",
    },

    notes: {
      type: String,
      default: "",
    },

    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: true,
    },

    stage: {
      type: String,
      enum: [
        "Applied",
        "Screening",
        "Interview",
        "Offer",
        "Hired",
        "Rejected",
      ],
      default: "Applied",
    },

    previousStage: {
      type: String,
      default: null,
    },

    interviewers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    appliedAt: {
      type: Date,
      default: Date.now,
    },

    stageChangedAt: {
      type: Date,
      default: Date.now,
    },

    alertDismissedAt: {
      type: Date,
      default: null,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
)
export const Application = mongoose.model("Application",applicationSchema)