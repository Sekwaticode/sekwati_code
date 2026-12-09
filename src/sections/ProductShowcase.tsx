"use client";
import productImage from "@/assets/showcase-frame-91.webp";
import astronautImage from "@/assets/showcase-frame-94.webp";
import handImage from "@/assets/showcase-frame-79.webp";
import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

const MotionImage = motion(Image);

export const ProductShowcase = () => {
  const sectionRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  // Each image drifts at its own speed as the section scrolls past, for a sense of depth.
  const translateY = useTransform(scrollYProgress, [0, 1], [150, -150]);
  const astronautY = useTransform(scrollYProgress, [0, 1], [260, -260]);
  const handY = useTransform(scrollYProgress, [0, 1], [-200, 200]);
  return (
    <section
      ref={sectionRef}
      className="py-24 overflow-x-clip"
    id="About"
    >
      <div className="container grid items-center gap-10 md:grid-cols-2 lg:gap-16">
        {/* Text column: centred on phones, left-aligned beside the images from tablet up. */}
        <div className="max-w-[540px] mx-auto md:mx-0 [&_.section-title]:md:text-left [&_.section-description]:md:text-left">
          {/* <div className="flex justify-center">
            <div className="tag">Boost your productivity</div>
          </div> */}
          <h2 className="section-title mt-5">
            Sekwati-code: Crafting Websites That Drive Results{" "}
          </h2>
          <p className="section-description mt-5">
            At Sekwaticode, we specialize in delivering tailored web solutions
            for businesses of all sizes. Whether you need a sleek landing page,
            a functional basic website or complex systems such as a booking
            platform or ecommerce website, we have got you covered. Our team
            prides itself on meticulous attention to detail, ensuring your
            website aligns perfectly with your vision and business goals. We
            believe in transparent and consistent communication, keeping you
            informed every step of the way. With commitment to delivering
            projects on time and exceeeding expectations, Sekwaticode is your
            trusted partner in building impactful online experiences.
          </p>
        </div>
        {/* Image column */}
        <div className="relative mx-auto w-full max-w-[520px]">
          <MotionImage
            src={productImage}
            alt=""
            sizes="(max-width: 768px) 92vw, 520px"
            className="w-full h-auto"
            style={{
              translateY,
            }} />
          <MotionImage
            src={astronautImage}
            alt=""
            sizes="160px"
            className="hidden md:block absolute -right-6 -top-6 w-28 lg:w-40 h-auto"
            style={{
              translateY: astronautY,
            }}
          />
          <MotionImage
            src={handImage}
            alt=""
            sizes="144px"
            className="hidden md:block absolute -left-6 bottom-6 w-24 lg:w-36 h-auto"
            style={{
              translateY: handY,
            }}
          />
        </div>
      </div>
    </section>
  );
};
