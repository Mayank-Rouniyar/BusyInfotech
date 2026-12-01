import { Application } from "../models/application.model.js";
export const checkApplicationAccess = async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({
        message: "Application not found",
      });
    }
    if (
      req.user.role === "interviewer" &&
      !application.interviewers.some(
        (id) => id.equals(req.user._id)
      )
    ) {
      return res.status(403).json({
        message: "Access denied",
      });
    }
    req.application = application;
    next();
  } catch (error) {
    next(error);
  }
}