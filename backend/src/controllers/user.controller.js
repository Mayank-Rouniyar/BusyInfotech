import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";
const hashToken = (token) => {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
};
const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
};

const generateAccessAndRefreshTokens = async (
    userId,
    oldRefreshTokenHash = null
) => {
    try {
        const user = await User.findById(userId);

        if (!user || !user.isActive) {
            throw new ApiError(401, "User not found or inactive");
        }

        const accessToken = user.generateAccessTokens();
        const refreshToken = user.generateRefreshTokens();

        const filter = { _id: userId };

        // During refresh, verify that the old token is still current
        if (oldRefreshTokenHash) {
            filter.refreshToken = oldRefreshTokenHash;
        }

        const updatedUser = await User.findOneAndUpdate(
            filter,
            {
                $set: {
                    refreshToken: hashToken(refreshToken)
                }
            },
            { new: true }
        );

        if (!updatedUser) {
            throw new ApiError(401, "Refresh token already used or revoked");
        }

        return { accessToken, refreshToken };

    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }

        throw new ApiError(
            500,
            "Something went wrong while generating tokens"
        );
    }
};
const registerUser=asyncHandler(async(req,res)=>{
    if(!req.body)
    {
        throw new ApiError(401,"res.body is empty")
    }
    const {name,email,password,role}=req.body
    if(!name||!email||!password||!role)
    {
        throw new ApiError(401,"All parameters are required")
    }
    const existingUser=await User.findOne({email})
    if(existingUser)
    {
        throw new ApiError(401,"User already exisit")
    }
    if (!["recruiter", "interviewer"].includes(role)) {
    throw new ApiError(400, "Invalid role");
}
    const user=await User.create({
        name,
        email,
        password,
        role:role,
    })
    if(!user)
    {
        throw new ApiError(401,"Some error caused while creating user")
    }
    const createdUser=await User.findById(user._id).select("-password -refreshToken")
    if(!createdUser)
    {
        throw new ApiError(404,"Created User not found")
    }
    return res
    .status(201)
    .json(new ApiResponse(200,createdUser,"User successfully registered"))
})

const refreshAccessToken = asyncHandler(async (req, res) => {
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

const oldRefreshTokenHash = hashToken(incomingRefreshToken);

const { accessToken, refreshToken } =
    await generateAccessAndRefreshTokens(
        decodedToken._id,
        oldRefreshTokenHash
    );
const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/"
};

return res
    .status(200)
    .cookie("accessToken", accessToken, {
        ...cookieOptions,
        maxAge: 15 * 60 * 1000,
    })
    .cookie("refreshToken", refreshToken, {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000,
    })
    .json(
        new ApiResponse(200, {}, "Tokens refreshed successfully")
    );
});
const loginUser=asyncHandler(async(req,res)=>{
    const {email,password}=req.body
    if(!email||!password)
    {
      throw new ApiError(401,"All fields are required")
    }
    const user=await User.findOne({email}).select("+password")
    if(!user)
    {
      throw new ApiError(404,"User with given email not found")
    }
    if (!user.isActive) {
    throw new ApiError(403, "Your account is deactivated");
}
    const checkPassword=await user.isPasswordCorrect(password)
  if(!checkPassword)
  {
    throw new ApiError(401,"It's wrong password")
  }
const { accessToken, refreshToken } =
    await generateAccessAndRefreshTokens(user._id);
  
  const safeUser={
    _id:user._id,
    name:user.name,
    email:user.email,
    role:user.role
  }
  const options={
        httpOnly:true,
        secure: process.env.NODE_ENV === "production",
        sameSite:"Strict",
        path:"/"
    }
  return res
    .status(200)
    .cookie("accessToken", accessToken, {
        ...cookieOptions,
        maxAge: 15 * 60 * 1000,
    })
    .cookie("refreshToken", refreshToken, {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000,
    })
    .json(
        new ApiResponse(200, { safeUser }, "User logged in successfully")
    );
})
const logoutuser = asyncHandler(async (req, res) => {

    const incomingRefreshToken = req.cookies?.refreshToken;

    if (incomingRefreshToken) {
    let decodedToken;

    try {
        decodedToken = jwt.verify(
            incomingRefreshToken,
            process.env.REFRESH_TOKEN_SECRET
        );
    } catch (error) {
        decodedToken = null;
    }

    if (decodedToken) {
        await User.findOneAndUpdate(
            {
                _id: decodedToken._id,
                refreshToken: hashToken(incomingRefreshToken)
            },
            {
                $set: { refreshToken: null }
            }
        );
    }
}
    const options = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/"
    };

return res
    .status(200)
    .clearCookie("accessToken", cookieOptions)
    .clearCookie("refreshToken", cookieOptions)
    .json(
        new ApiResponse(200, {}, "User successfully logged out")
    );
});
const getCurrentUser=asyncHandler(async(req,res)=>{
  const userId=req.user?._id
  if(!userId)
  {
    throw new ApiError(401,"User Id is not present")
  }
  const currentUser=await User.findById(userId).select("-password -refreshToken")
  if(!currentUser)
  {
    throw new ApiError(404,"Current User not found")
  }
  return res
  .status(200)
  .json(new ApiResponse(200,currentUser,"Current User found successfully"))
})
const getAllUser=asyncHandler(async(req,res)=>{
   const { role } = req.query;
   const filter = {};
   if (role && ["recruiter", "interviewer"].includes(role)) {
     filter.role = role;
   }
   const users = await User.find(filter).select("name email role isActive").sort({ name: 1 });
   return res
   .status(200)
   .json(new ApiResponse(200, users, "All Users Successfully fetched"))
})
export{
    registerUser,
    refreshAccessToken,
    loginUser,
    logoutuser,
    getCurrentUser,
    getAllUser
}