"use client";

import { useEffect, useRef, useState } from "react";
import ROSLIB from "roslib";

export default function Home() {
  const rosRef = useRef(null);
  const latestRef = useRef({
    cog: 0,
    sog: 0,
    coords: { lat: 0, lon: 0 },
  });

  const [isRosConnected, setIsRosConnected] = useState(false);
  const [cog, setCog] = useState(0);
  const [sog, setSog] = useState(0);
  const [coords, setCoords] = useState({ lat: 0, lon: 0 });

  useEffect(() => {
    const ros = new ROSLIB.Ros({
      url: "ws://localhost:9090",
    });

    rosRef.current = ros;

    ros.on("connection", () => {
      console.log("Connected ✅");
      setIsRosConnected(true);
    });

    ros.on("error", (error) => {
      console.log("Error ❌", error);
      setIsRosConnected(false);
    });

    ros.on("close", () => {
      console.log("Closed 🔌");
      setIsRosConnected(false);
    });

    return () => ros.close();
  }, []);

  useEffect(() => {
    if (!rosRef.current || !isRosConnected) return;

    const ros = rosRef.current;

    const cogTopic = new ROSLIB.Topic({
      ros,
      name: process.env.NEXT_PUBLIC_COG_SUB,
      messageType: "std_msgs/Float64",
    });

    const sogTopic = new ROSLIB.Topic({
      ros,
      name: process.env.NEXT_PUBLIC_SOG_SUB,
      messageType: "std_msgs/msg/Float64",
    });

    const coordsTopic = new ROSLIB.Topic({
      ros,
      name: process.env.NEXT_PUBLIC_COORDINATE_SUB,
      messageType: "geometry_msgs/msg/PoseStamped",
    });

    cogTopic.subscribe((msg) => {
      latestRef.current.cog = msg.data;
    });

    sogTopic.subscribe((msg) => {
      latestRef.current.sog = msg.data;
    });

    coordsTopic.subscribe((msg) => {
      console.log("POSE RAW:", msg);

      latestRef.current.coords = {
        lat: msg.pose.position.y,
        lon: msg.pose.position.x,
      };
    });

    return () => {
      cogTopic.unsubscribe();
      sogTopic.unsubscribe();
      coordsTopic.unsubscribe();
    };
  }, [isRosConnected]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCog(latestRef.current.cog);
      setSog(latestRef.current.sog);
      setCoords(latestRef.current.coords);
    }, 500);

    return () => clearInterval(interval);
  }, []);

  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (date) =>
    date.toLocaleTimeString("en-GB", { hour12: false });

  const formatDate = (date) =>
    date.toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const [pulse, setPulse] = useState(false);

  setInterval(() => {
    setCog(latestRef.current.cog);
    setSog(latestRef.current.sog);
    setCoords(latestRef.current.coords);

    setPulse(true);
    setTimeout(() => setPulse(false), 150);
  }, 500);

  const normalize = (val) => (val % 1) * 100;
  const [displayCog, setDisplayCog] = useState(0);
  const [displaySog, setDisplaySog] = useState(0);

  useEffect(() => {
    let frame;

    const animate = () => {
      setDisplayCog((prev) => prev + (cog - prev) * 0.1);
      setDisplaySog((prev) => prev + (sog - prev) * 0.1);
      frame = requestAnimationFrame(animate);
    };

    animate();

    return () => cancelAnimationFrame(frame);
  }, [cog, sog]);

  const [smoothCog, setSmoothCog] = useState(0);

  useEffect(() => {
    let frame;

    const animate = () => {
      setSmoothCog((prev) => prev + (cog - prev) * 0.08);
      frame = requestAnimationFrame(animate);
    };

    animate();

    return () => cancelAnimationFrame(frame);
  }, [cog]);

  return (
    <div className="min-h-screen bg-black text-white p-6 relative overflow-hidden">
      {/* 🌌 Background glow */}
      <div className="absolute inset-0 opacity-10 animate-pulse pointer-events-none">
        <div className="w-full h-full bg-gradient-to-tr from-blue-500 via-transparent to-green-500 blur-3xl" />
      </div>

      <div className="relative w-full max-w-6xl mx-auto space-y-6">
        <div className="absolute inset-0 opacity-20 pointer-events-none">
          <div className="w-full h-full animate-pulse bg-gradient-to-tr from-blue-500/10 via-transparent to-green-500/10 blur-3xl" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
          <div>
            <h1 className="text-3xl font-bold tracking-widest text-blue-400">
              NALA LEVIATHAN
            </h1>
            <p className="text-xs text-zinc-500">Autonomous Marine System</p>
          </div>

          {/* Clock + Status */}
          <div className="text-right space-y-1">
            <p className="text-lg font-mono text-green-400">
              {formatTime(time)}
            </p>
            <p className="text-xs text-zinc-400">{formatDate(time)}</p>

            <div className="flex items-center justify-end gap-2 mt-1">
              <div
                className={`w-2 h-2 rounded-full ${isRosConnected ? "bg-green-500 animate-pulse" : "bg-red-500"}`}
              />
              <span className="text-xs text-zinc-400">
                {isRosConnected ? "ONLINE" : "OFFLINE"}
              </span>
            </div>
          </div>
        </div>

        {/* Layout */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* LEFT PANEL */}
          <div className="space-y-6">
            {/* COG */}
            <div className="bg-zinc-900/80 backdrop-blur rounded-2xl p-6 border border-zinc-800 shadow-xl">
              <h2 className="text-xs text-zinc-500 uppercase tracking-wider">
                Course Over Ground
              </h2>

              <p className="text-5xl font-mono tracking-wider text-blue-400 mt-2 bg-zinc-900/70 backdrop-blur-xl rounded-xl transition-all duration-300 hover:drop-shadow-[0_0_12px_rgba(59,130,246,0.8)]">
                {displayCog.toFixed(1)}°
              </p>

              {/* Compass */}
              <div className="mt-6 flex items-center justify-center relative">
                <div className="w-36 h-36 rounded-full border border-zinc-700 flex items-center justify-center relative shadow-inner">
                  {/* Radar rings */}
                  <div className="absolute w-full h-full border border-green-500/10 rounded-full animate-ping" />

                  {/* Direction labels */}
                  <span className="absolute top-2 text-xs text-zinc-500">
                    N
                  </span>
                  <span className="absolute bottom-2 text-xs text-zinc-500">
                    S
                  </span>
                  <span className="absolute left-2 text-xs text-zinc-500">
                    W
                  </span>
                  <span className="absolute right-2 text-xs text-zinc-500">
                    E
                  </span>

                  {/* Needle */}
                  <div className="absolute flex items-center justify-center">
                    <div
                      className="relative flex items-start justify-center"
                      style={{
                        transform: `rotate(${smoothCog}deg)`,
                      }}
                    >
                      {/* Needle */}
                      <div className="w-1 h-16 bg-blue-400 rounded-full shadow-[0_0_12px_rgba(59,130,246,0.9)]" />

                      {/* Center dot */}
                      <div className="absolute w-3 h-3 bg-blue-300 rounded-full shadow-md" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* SOG */}
            <div className="bg-zinc-900/80 backdrop-blur rounded-2xl p-6 border border-zinc-800 shadow-xl">
              <h2 className="text-xs text-zinc-500 uppercase tracking-wider">
                Speed Over Ground
              </h2>

              <p className="text-3xl font-mono tracking-wider bg-zinc-900/70 backdrop-blur-xl rounded-xl text-green-400 mt-2 transition-all duration-300 hover:drop-shadow-[0_0_12px_rgba(34,197,94,0.8)]">
                {displaySog.toFixed(1)} kn
              </p>

              <div className="mt-4 h-2 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-green-400 transition-all duration-300"
                  style={{ width: `${Math.min(sog * 10, 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* CENTER PANEL (MAP) */}
          <div className="bg-zinc-900/80 backdrop-blur rounded-2xl p-6 border border-zinc-800 shadow-xl flex flex-col">
            <h2 className="text-xs text-zinc-500 uppercase tracking-wider mb-4">
              Navigation Map
            </h2>

            <div className="flex-1 bg-black rounded-xl relative overflow-hidden border border-green-500/10">
              {/* 🌐 Radar background glow */}
              <div className="absolute inset-0 bg-green-500/5 blur-2xl pointer-events-none" />

              {/* 🧱 Grid */}
              <div className="absolute inset-0 bg-[linear-gradient(rgba(0,255,100,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,100,0.08)_1px,transparent_1px)] bg-[size:25px_25px]" />

              {/* 🎯 Radar sweep (FIXED) */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div
                  className="w-[200%] h-[200%] animate-spin-slow"
                  style={{
                    top: `${normalize(coords.lat)}%`,
                    left: `${normalize(coords.lon)}%`,
                    transform: "translate(-50%, -50%)",
                  }}
                >
                  <div className="w-full h-full bg-gradient-to-r from-transparent via-green-400/20 to-transparent" />
                </div>
              </div>

              {/* 📡 Radar pulse rings */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-40 h-40 border border-green-500/20 rounded-full animate-ping" />
              </div>

              {/* 🚢 Ship marker (alive now) */}
              <div
                className="absolute w-4 h-4 bg-green-400 rounded-full shadow-[0_0_15px_rgba(34,197,94,0.9)] transition-all duration-500"
                style={{
                  top: `50%`,
                  left: `50%`,
                  transform: "translate(-50%, -50%)",
                }}
              />

              {/* 🧭 Crosshair */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-10 h-10 border border-green-400/30 rounded-full" />
              </div>

              {/* 📟 HUD text */}
              <div className="absolute bottom-2 left-2 text-xs text-green-400 font-mono">
                SCANNING...
              </div>

              <div className="absolute top-2 right-2 text-xs text-green-400 font-mono">
                LAT {coords.lat.toFixed(3)} | LON {coords.lon.toFixed(3)}
              </div>
            </div>

            <div className="mt-4 text-xs text-zinc-400">
              Last known position plotted
            </div>
          </div>

          {/* RIGHT PANEL */}
          <div className="space-y-6">
            {/* Coordinates */}
            <div className="bg-zinc-900/80 backdrop-blur rounded-2xl p-6 border border-zinc-800 shadow-xl">
              <h2 className="text-xs text-zinc-500 uppercase tracking-wider">
                Coordinates
              </h2>

              <div className="mt-4 space-y-2 font-mono text-lg">
                <p>
                  LAT:{" "}
                  <span className="text-yellow-400">
                    {coords.lat.toFixed(6)}
                  </span>
                </p>
                <p>
                  LON:{" "}
                  <span className="text-yellow-400">
                    {coords.lon.toFixed(6)}
                  </span>
                </p>
              </div>
            </div>

            {/* System panel */}
            <div className="bg-zinc-900/80 backdrop-blur rounded-2xl p-6 border border-zinc-800 shadow-xl">
              <h2 className="text-xs text-zinc-500 uppercase tracking-wider">
                System Telemetry
              </h2>

              <div className="mt-4 space-y-3 text-sm font-mono">
                <div className="flex justify-between">
                  <span>ENGINE</span>
                  <span className="text-green-400">OK</span>
                </div>

                <div className="flex justify-between">
                  <span>NAV SYS</span>
                  <span className="text-green-400">ACTIVE</span>
                </div>

                <div className="flex justify-between">
                  <span>DATA LINK</span>
                  <span
                    className={
                      isRosConnected ? "text-green-400" : "text-red-400"
                    }
                  >
                    {isRosConnected ? "STABLE" : "LOST"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
