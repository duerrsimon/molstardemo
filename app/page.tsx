"use client";

import { MolStarWrapper } from "./molstar";
import React, { useState, useEffect } from "react";

export default function Home() {



  return (
    <div className="container mx-auto">
      <main className="pt-20">
        <div className="relative mt-24 w-1/2">
          <MolStarWrapper
            structureUrl="/structure.cif"
          />
        </div>
      </main>
    </div>
  );
}
