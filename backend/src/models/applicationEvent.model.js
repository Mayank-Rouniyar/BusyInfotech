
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
);

applicationEventSchema.index({ applicationId: 1, createdAt: 1 });

const preventMutation = function () {
  throw new Error("ApplicationEvent records are immutable and cannot be modified or deleted");
};

applicationEventSchema.pre("updateOne", preventMutation);
applicationEventSchema.pre("updateMany", preventMutation);
applicationEventSchema.pre("findOneAndUpdate", preventMutation);
applicationEventSchema.pre("deleteOne", preventMutation);
applicationEventSchema.pre("deleteMany", preventMutation);
applicationEventSchema.pre("findOneAndDelete", preventMutation);

export const ApplicationEvent = mongoose.model("ApplicationEvent", applicationEventSchema);
