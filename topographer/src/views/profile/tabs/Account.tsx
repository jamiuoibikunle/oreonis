import { useSelector } from "react-redux";
import type { RootState } from "../../../store";

export const Account = () => {
  const store = useSelector((state: RootState) => state.user);

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col shadow rounded-lg">
        <p className="p-3">About</p>
        <hr className="text-blue-100" />
        <div className="p-3 flex flex-col gap-3">
          <input
            type="text"
            name="about"
            id="about"
            placeholder="Nothing to see here. Click to edit"
            className="py-3 focus:outline-none"
          />
          <button className="w-fit  p-3 bg-blue-500 text-white rounded-full">
            Save Changes
          </button>
        </div>
      </section>
      <section className="flex flex-col shadow rounded-lg">
        <p className="p-3">Contact Details</p>
        <hr className="text-blue-100" />
        <div className="grid grid-cols-2 gap-5 p-3">
          <label className="flex flex-col gap-3">
            <span>First Name</span>
            <input
              type="text"
              name="firstName"
              id="firstName"
              defaultValue={store.user.firstName}
              className="p-2 border border-gray-300 rounded-lg"
            />
          </label>
          <label className="flex flex-col gap-3">
            <span>Last Name</span>
            <input
              type="text"
              name="lastName"
              id="lastName"
              defaultValue={store.user.lastName}
              className="p-2 border border-gray-300 rounded-lg"
            />
          </label>
          <label className="flex flex-col gap-3">
            <span>Phone Number</span>
            <input
              type="number"
              name="phone"
              id="phone"
              className="p-2 border border-gray-300 rounded-lg disabled:opacity-50"
              disabled
            />
          </label>
          <label className="flex flex-col gap-3">
            <span>Email Address</span>
            <input
              type="email"
              name="email"
              id="email"
              value={store.user.email}
              className="p-2 border border-gray-300 rounded-lg disabled:opacity-50"
              disabled
            />
          </label>
          <button className="w-fit  p-3 bg-blue-500 text-white rounded-full">
            Save Changes
          </button>
        </div>
      </section>
      <section className="flex flex-col shadow rounded-lg">
        <p className="p-3">Experience</p>
        <hr className="text-blue-100" />
        <section>
          <div className="p-3">
            <p>Terriotory Sales Representative</p>
            <div className="inline-flex gap-5 items-center">
              <span>Guardsquare</span>
              &middot;
              <span className="opacity-60">Full-time</span>
              &middot;
              <span className="opacity-60">Jan 2022 - Present</span>
              &middot;
              <span className="opacity-60">1 year 9 months</span>
            </div>
          </div>
        </section>
      </section>
    </div>
  );
};
