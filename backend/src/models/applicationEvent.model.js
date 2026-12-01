
import mongoose from "mongoose"
const applicationEventSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
      required: true,
    },

    type: {
      type: String,
      enum: [
        "APPLICATION_CREATED",
        "STAGE_CHANGED",
        "REJECTED",
        "REINSTATED",
        "FEEDBACK_ADDED",
      ],
      required: true,
    },

    oldStage: {
      type: String,
      default: null,
    },

    newStage: {
      type: String,
      default: null,
    },

    message: {
      type: String,
      trim: true,
      default: "",
    },

    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
)
export const ApplicationEvent = mongoose.model("ApplicationEvent",applicationEventSchema)
