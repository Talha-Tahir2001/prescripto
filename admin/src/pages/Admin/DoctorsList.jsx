import { useContext, useEffect, useState } from "react";
import { AdminContext } from "../../context/AdminContext";
import WeeklyScheduleEditor from "../../components/WeeklyScheduleEditor";

const DoctorsList = () => {
  const { doctors, aToken, getAllDoctors, changeAvailability, updateDoctorSchedule } =
    useContext(AdminContext);
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (aToken) {
      getAllDoctors();
    }
  }, [aToken]);

  return (
    <div className="m-5 max-h-[90vh] overflow-y-scroll">
      <h1 className="text-lg font-medium">All Doctors</h1>
      <div className="w-full flex flex-wrap gap-4 pt-5 gap-y-6">
        {doctors.map((item, index) => (
          <div
            className="border border-indigo-200 rounded-xl max-w-56 overflow-hidden cursor-pointer group"
            key={index}
          >
            <img
              className="bg-indigo-50 group-hover:bg-primary transition-all duration-500"
              src={item.image}
              alt=""
            />
            <div className="p-4">
              <p className="text-neutral-800 text-lg font-medium">
                {item.name}
              </p>
              <p className="text-zinc-600 text-sm">{item.speciality}</p>
              <div className="mt-2 flex items-center gap-1 text-sm">
                <input
                  onChange={() => changeAvailability(item._id)}
                  type="checkbox"
                  checked={item.available}
                />
                <p>Available</p>
              </div>
              <button
                type="button"
                className="mt-3 text-sm text-primary underline"
                onClick={() => setEditingDoctor(editingDoctor === item._id ? null : item._id)}
              >
                {editingDoctor === item._id ? "Hide schedule" : "Edit schedule"}
              </button>
              {editingDoctor === item._id && (
                <WeeklyScheduleEditor
                  schedule={item.weeklySchedule}
                  saving={saving}
                  onSave={async (schedule) => {
                    setSaving(true);
                    await updateDoctorSchedule(item._id, schedule);
                    setSaving(false);
                  }}
                />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DoctorsList;
