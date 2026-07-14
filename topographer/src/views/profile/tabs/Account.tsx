import { useSelector } from "react-redux";
import type { RootState } from "../../../store";
import { Input } from "../../../components/Input";
import { useEffect, useState, type ChangeEvent } from "react";
import axios from "axios";
import { endpoints } from "../../../endpoints";
import { toast, ToastContainer } from "react-toastify";
import type { Role } from "../../../types";
import { MdDelete } from "react-icons/md";

export const Account = () => {
  return (
    <div className="flex flex-col gap-5">
      <About />
      <ContactDetails />
      <Experience />

      <ToastContainer />
    </div>
  );
};

const About = () => {
  return (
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
        <button className="w-fit  p-3 bg-brand-primary text-white rounded-full">
          Save Changes
        </button>
      </div>
    </section>
  );
};

const ContactDetails = () => {
  const store = useSelector((state: RootState) => state.user);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
  });

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    try {
      const token = localStorage.getItem("token");

      const { data } = await axios.put(
        endpoints.base + "/api/v1/account/update",
        {
          first_name: form.firstName || null,
          last_name: form.lastName || null,
        },
        {
          headers: {
            Authorization: "Bearer " + token,
          },
        },
      );

      toast.info(data.message, {
        position: "bottom-left",
        autoClose: 2500,
        onClose: () => {
          setForm({
            firstName: "",
            lastName: "",
          });
        },
      });
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        toast.error(err.response?.data?.message || err?.message, {
          position: "bottom-left",
        });
      }
    }
  };

  return (
    <section className="flex flex-col shadow rounded-lg">
      <p className="p-3">Contact Details</p>
      <hr className="text-blue-100" />
      <div className="grid grid-cols-2 gap-5 p-3">
        <Input
          label="First Name"
          type="text"
          name="firstName"
          id="firstName"
          defaultValue={store.user.firstName}
          onChange={onChange}
          className="p-2 border border-gray-300 rounded-lg"
        />
        <Input
          label="Last Name"
          type="text"
          name="lastName"
          id="lastName"
          defaultValue={store.user.lastName}
          onChange={onChange}
          className="p-2 border border-gray-300 rounded-lg"
        />
        <Input
          label="Phone Number"
          type="number"
          name="phone"
          id="phone"
          onChange={onChange}
          className="p-2 border border-gray-300 rounded-lg"
        />
        <Input
          label="Email Address"
          type="email"
          name="email"
          id="email"
          onChange={onChange}
          className="p-2 border border-gray-300 rounded-lg"
        />
        <button
          onClick={handleSubmit}
          className="w-fit  p-3 bg-brand-primary text-white rounded-full"
        >
          Save Changes
        </button>
      </div>
    </section>
  );
};

const Experience = () => {
  const [shouldEdit, setShouldEdit] = useState(false);

  const [, setLoading] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);
  const [refresh, setRefresh] = useState(false);

  const [form, setForm] = useState({
    title: "",
    company: "",
    startedAt: "",
    endedAt: "",
  });

  const triggerRefresh = () => setRefresh(!refresh);

  useEffect(() => {
    const fetchRoles = async () => {
      try {
        setLoading(true);

        const token = localStorage.getItem("token");

        const { data } = await axios.get(
          endpoints.base + "/api/v1/account/roles",
          { headers: { Authorization: "Bearer " + token } },
        );

        setRoles(data.data);
      } finally {
        setLoading(false);
      }
    };

    fetchRoles();
  }, [refresh]);

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    try {
      const token = localStorage.getItem("token");

      const { data } = await axios.post(
        endpoints.base + "/api/v1/account/roles/add",
        {
          title: form.title,
          company: form.company,
          started_at: new Date(form.startedAt),
          ended_at: form.endedAt ? new Date(form.endedAt) : null,
        },
        {
          headers: {
            Authorization: "Bearer " + token,
          },
        },
      );

      toast.info(data.message, {
        position: "bottom-left",
        autoClose: 2500,
        onClose: () => {
          setForm({
            title: "",
            company: "",
            startedAt: "",
            endedAt: "",
          });

          triggerRefresh();
        },
      });
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        toast.error(err.response?.data?.message || err?.message, {
          position: "bottom-left",
        });
      }
    } finally {
      setShouldEdit(false);
    }
  };

  return (
    <section className="flex flex-col shadow rounded-lg">
      <div className="p-3 flex items-center justify-between">
        <span>Experience</span>
        <button
          onClick={() => setShouldEdit(true)}
          hidden={shouldEdit}
          className="text-brand-primary"
        >
          Add
        </button>
      </div>
      <hr className="text-blue-100" />
      <section hidden={shouldEdit}>
        {roles.map((role, index) => (
          <RoleCard role={role} triggerRefresh={triggerRefresh} key={index} />
        ))}
      </section>
      <section hidden={!shouldEdit} className="grid grid-cols-2 gap-4 p-4">
        <Input
          label="Title"
          type="text"
          name="title"
          id="title"
          value={form.title || ""}
          onChange={onChange}
          className="p-3 border border-gray-300 rounded-lg"
        />
        <Input
          label="Company"
          type="text"
          name="company"
          id="company"
          value={form.company || ""}
          onChange={onChange}
          className="p-3 border border-gray-300 rounded-lg"
        />

        <Input
          label="Started From"
          type="text"
          name="startedAt"
          id="startedAt"
          value={form.startedAt || ""}
          placeholder="DD/MM/YYYY"
          onChange={onChange}
          className="p-3 border border-gray-300 rounded-lg"
        />
        <Input
          label="Ended At"
          type="text"
          name="endedAt"
          id="endedAt"
          placeholder="DD/MM/YYYY"
          value={form.endedAt || ""}
          onChange={onChange}
          className="p-3 border border-gray-300 rounded-lg"
        />
        <p className="col-span-2">
          * Leave ended at empty if still working here
        </p>
        <button
          onClick={handleSubmit}
          className="w-fit p-3 bg-brand-primary text-white rounded-full"
        >
          Save Changes
        </button>
      </section>
    </section>
  );
};

export const RoleCard = ({
  role,
  triggerRefresh,
}: {
  role: Role;
  triggerRefresh: () => void;
}) => {
  const [shouldDelete, setShouldDelete] = useState(false);
  const [input, setInput] = useState("");

  const deleteRole = async () => {
    try {
      if (input !== role.title) return;

      const token = localStorage.getItem("token");

      const { data } = await axios.delete(
        endpoints.base + "/api/v1/account/roles/" + role.id,
        { headers: { Authorization: "Bearer " + token } },
      );

      toast.info(data.message, {
        position: "bottom-left",
        autoClose: 2500,
        onClose: () => triggerRefresh(),
      });
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        toast.error(err.response?.data?.message || err?.message, {
          position: "bottom-left",
          autoClose: 2500,
        });
      }
    }
  };

  return (
    <div className="p-3 border-b border-blue-100 flex flex-col gap-4">
      <section className="flex items-center justify-between">
        <aside>
          <p>{role.title}</p>
          <div className="inline-flex gap-5 items-center">
            <span>{role.company}</span>
            &middot;
            <span className="opacity-60">Full-time</span>
            &middot;
            <span className="opacity-60">
              {new Date(role.started_at).toLocaleDateString("en-GB", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
              {" - "}
              {role.ended_at
                ? new Date(role.ended_at).toLocaleDateString("en-GB", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })
                : "Present"}
            </span>
          </div>
        </aside>
        <button
          hidden={shouldDelete}
          onClick={() => setShouldDelete(true)}
          className="text-red-500"
        >
          <MdDelete size={20} />
        </button>
      </section>
      <div hidden={!shouldDelete} className="flex flex-col gap-3">
        <input
          type="text"
          name="title"
          id="title"
          placeholder={`Type "${role.title}" to delete`}
          onChange={(e) => setInput(e.target.value)}
          className="p-3 border border-gray-300 rounded-lg"
        />
        <section className="inline-flex gap-4 items-center">
          <button
            disabled={input !== role.title}
            onClick={deleteRole}
            className="bg-red-700 text-white w-fit py-2 px-4 rounded-lg disabled:cursor-not-allowed disabled:opacity-50"
          >
            Delete
          </button>
          <button
            onClick={() => setShouldDelete(false)}
            className="bg-brand-primary text-white w-fit py-2 px-4 rounded-lg"
          >
            Cancel
          </button>
        </section>
      </div>
    </div>
  );
};
