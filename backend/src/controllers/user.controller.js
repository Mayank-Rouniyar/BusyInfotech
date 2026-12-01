import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
const registerUser=asyncHandler(async(req,res)=>{
    if(!res.body)
    {
        throw new ApiError(401,"res.body is empty")
    }
    const {name,email,password,role}=req.body
    if(!name||!email||!password||!role)
    {
        throw new ApiError(401,"All parameters are required")
    }
    const existingUser=await User.find({email})
    if(existingUser)
    {
        throw new ApiError(401,"User already exisit")
    }
    const user=await User.create({
        name,
        email,
        password,
        role:role||"interviewer",
    })
    if(!user)
    {
        throw new ApiError(401,"Some error caused while creating user")
    }
    const createdUser=await User.findById(user._id).select("-password")
    if(!createdUser)
    {
        throw new ApiError(404,"Created User not found")
    }
    return res
    .status(201)
    .json(new ApiResponse(200,createdUser,"User successfully registered"))
})

export const refreshAccessToken = asyncHandler(async (req, res) => {
  // 1. Get refresh token from cookie
  const incomingRefreshToken = req.cookies?.refreshToken;

  if (!incomingRefreshToken) {
    throw new ApiError(401, "Refresh token is missing");
  }

  // 2. Verify refresh token
  let decodedToken;

  try {
    decodedToken = jwt.verify(
      incomingRefreshToken,
      process.env.REFRESH_TOKEN_SECRET
    );
  } catch (error) {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

  // 3. Find user
  const user = await User.findById(decodedToken._id);

  if (!user || !user.isActive) {
    throw new ApiError(401, "User not found or inactive");
  }

  // 4. Generate new access token
  const accessToken = user.generateAccessTokens();

  // 5. Set new access token cookie
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  };

  return res
    .status(200)
    .cookie("accessToken", accessToken, {
      ...options,
      maxAge: 15 * 60 * 1000,
    })
    .json(
      new ApiResponse(200, {}, "Access token refreshed successfully")
    );
});

export{
    registerUser,
    refreshAccessToken
}