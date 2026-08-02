import validator from "validator";
import bcrypt from "bcrypt";
import { v2 as cloudinary } from "cloudinary";
import doctorModel from "../models/doctorModel.js";
import jwt from "jsonwebtoken";
import appointmentModel from "../models/appointmentModel.js";
import userModel from "../models/userModel.js";
import { sendDoctorWelcomeEmail } from "../services/mailService.js";
import { normalizeWeeklySchedule } from "../utils/weeklySchedule.js";

// API for adding doctor
const addDoctor = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      speciality,
      degree,
      experience,
      about,
      fees,
      address,
    } = req.body;
    const imageFile = req.file;

    // checking for all data to add doctor
    if (
      !name ||
      !email ||
      !password ||
      !speciality ||
      !degree ||
      !experience ||
      !about ||
      !fees ||
      !address
    ) {
      return res.json({ success: false, message: "Missing Details" });
    }

    // validating email format
    if (!validator.isEmail(email)) {
      return res.json({
        success: false,
        message: "Please enter a valid email",
      });
    }

    // validating strong password
    if (password.length < 8) {
      return res.json({
        success: false,
        message: "Please enter a strong password",
      });
    }

    // hashing doctor password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // upload image to cloudinary
    const imageUpload = await cloudinary.uploader.upload(imageFile.path, {
      resource_type: "image",
    });
    const imageUrl = imageUpload.secure_url;

    const doctorData = {
      name,
      email,
      image: imageUrl,
      password: hashedPassword,
      speciality,
      degree,
      experience,
      about,
      fees,
      address: JSON.parse(address),
      date: Date.now(),
    };

    const newDoctor = new doctorModel(doctorData);
    await newDoctor.save();

    try {
      await sendDoctorWelcomeEmail({ name, email, password });
      res.json({ success: true, message: "Doctor added and welcome email sent" });
    } catch (emailError) {
      console.log("Welcome email failed, but doctor was saved:", emailError.message);
      console.error("Email Error:");
      console.error(emailError);
      console.error(emailError.stack);
      res.json({ success: true, message: "Doctor added but welcome email could not be sent" });
    }
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API for admin Login
const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      email === process.env.ADMIN_EMAIL &&
      password === process.env.ADMIN_PASSWORD
    ) {
      const token = jwt.sign(email + password, process.env.JWT_SECRET);
      res.json({ success: true, token });
    } else {
      res.json({ success: false, message: "Invalid credentials" });
    }
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to get all doctors list for admin panel
const allDoctors = async (req, res) => {
  try {
    const doctors = await doctorModel.find({}).select("-password");
    res.json({ success: true, doctors });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to update a doctor's recurring weekly schedule
const updateDoctorSchedule = async (req, res) => {
  try {
    const { docId, weeklySchedule } = req.body;
    if (!docId || !weeklySchedule) {
      return res.json({ success: false, message: "Schedule details are required" });
    }

    const schedule = normalizeWeeklySchedule(weeklySchedule);
    const doctor = await doctorModel.findByIdAndUpdate(
      docId,
      { weeklySchedule: schedule },
      { new: true }
    ).select("-password");

    if (!doctor) {
      return res.json({ success: false, message: "Doctor not found" });
    }

    res.json({ success: true, message: "Doctor schedule updated", weeklySchedule: doctor.weeklySchedule });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to get all appointments list
const appointmentsAdmin = async (req, res) => {
  try {
    const appointments = await appointmentModel.find({});
    res.json({ success: true, appointments });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API for appointment cancellation
const appointmentCancel = async (req, res) => {
  try {
    const { appointmentId } = req.body;

    const appointmentData = await appointmentModel.findById(appointmentId);

    await appointmentModel.findByIdAndUpdate(appointmentId, {
      cancelled: true,
    });

    // releasing doctor slot

    const { docId, slotDate, slotTime } = appointmentData;

    const doctorData = await doctorModel.findById(docId);

    let slots_booked = doctorData.slots_booked;

    slots_booked[slotDate] = slots_booked[slotDate].filter(
      (e) => e !== slotTime
    );

    await doctorModel.findByIdAndUpdate(docId, { slots_booked });

    res.json({ success: true, message: "Appointment Cancelled" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to get dashboard data for admin panel
const adminDashboard = async (req, res) => {
  try {
    const doctors = await doctorModel.find({});
    const users = await userModel.find({});
    const appointments = await appointmentModel.find({});

    const dailyMap = new Map();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let index = 6; index >= 0; index -= 1) {
      const date = new Date(today);
      date.setDate(today.getDate() - index);
      const key = date.toISOString().slice(0, 10);
      dailyMap.set(key, {
        date: key.slice(5),
        appointments: 0,
        completed: 0,
        cancelled: 0,
        revenue: 0,
      });
    }

    appointments.forEach((appointment) => {
      const key = new Date(appointment.date).toISOString().slice(0, 10);
      const day = dailyMap.get(key);
      if (!day) return;
      day.appointments += 1;
      if (appointment.isCompleted) day.completed += 1;
      if (appointment.cancelled) day.cancelled += 1;
      if (appointment.payment && !appointment.cancelled) day.revenue += appointment.amount;
    });

    const dashData = {
      doctors: doctors.length,
      appointments: appointments.length,
      patients: users.length,
      latestAppointments: appointments.reverse().slice(0, 5),
      appointmentTrends: Array.from(dailyMap.values()),
      statusSummary: [
        { name: "Completed", value: appointments.filter((item) => item.isCompleted).length },
        { name: "Pending", value: appointments.filter((item) => !item.isCompleted && !item.cancelled).length },
        { name: "Cancelled", value: appointments.filter((item) => item.cancelled).length },
      ],
    };

    res.json({ success: true, dashData });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export {
  addDoctor,
  loginAdmin,
  allDoctors,
  updateDoctorSchedule,
  appointmentsAdmin,
  appointmentCancel,
  adminDashboard,
};
