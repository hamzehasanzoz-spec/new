import { motion } from "framer-motion";

const PARTICLES = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2;
  const distance = 32 + (i % 4) * 15;
  return {
    id: i,
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    size: 3 + (i % 3) * 2,
  };
});

export default function ParticleBurst({ x, y, color = "#5CE08A" }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-50">
      <div className="absolute" style={{ left: x, top: y }}>
        <motion.span
          initial={{ scale: 0.4, opacity: 0.9 }}
          animate={{ scale: 2.4, opacity: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="absolute -left-8 -top-8 h-16 w-16 rounded-full"
          style={{ background: color, filter: "blur(14px)" }}
        />
        {PARTICLES.map((particle) => (
          <motion.span
            key={particle.id}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{ x: particle.x, y: particle.y, opacity: 0, scale: 0.2 }}
            transition={{ duration: 0.62, ease: "easeOut" }}
            className="absolute rounded-full"
            style={{
              width: particle.size,
              height: particle.size,
              marginLeft: -particle.size / 2,
              marginTop: -particle.size / 2,
              background: color,
              boxShadow: `0 0 10px ${color}`,
            }}
          />
        ))}
      </div>
    </div>
  );
}