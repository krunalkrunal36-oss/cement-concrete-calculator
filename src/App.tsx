import React, { useState, useMemo, useEffect } from 'react';
import { Header } from './components/Header';
import { CalculatorForm } from './components/CalculatorForm';
import { ResultsDisplay } from './components/ResultsDisplay';
import { DetailedCalculationGuide } from './components/DetailedCalculationGuide';
import { CivilEngineeringArticles } from './components/CivilEngineeringArticles';
import { AdUnit } from './components/AdUnit';
import { Footer } from './components/Footer';

import { 
  StructureType, 
  UnitSystem, 
  ConcreteGrade, 
  DimensionInputs, 
  MaterialRates 
} from './types';
import { calculateConcreteMaterials } from './utils/calculator';

const STORAGE_KEY = 'civiljungles_calc_state_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<'calculator' | 'guide' | 'grades' | 'proscons'>('calculator');
  
  // Initialize state with localStorage values if available
  const [unitSystem, setUnitSystemState] = useState<UnitSystem>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved).unitSystem || 'metric';
    } catch (e) {}
    return 'metric';
  });

  const [currency, setCurrency] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved).currency || '₹';
    } catch (e) {}
    return '₹';
  });

  // Selected Structure Type
  const [structure, setStructure] = useState<StructureType>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved).structure || 'slab';
    } catch (e) {}
    return 'slab';
  });

  // Dimension Inputs
  const [inputs, setInputs] = useState<DimensionInputs>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && JSON.parse(saved).inputs) return JSON.parse(saved).inputs;
    } catch (e) {}
    return {
      length: 10,       // 10 meters
      width: 6,         // 6 meters
      thickness: 0.125, // 0.125m (12.5cm / 5 inches)
      quantity: 1,

      diameter: 0.45,   // 45cm diameter for round column
      height: 3.2,      // 3.2m height

      bottomLength: 1.8,
      bottomWidth: 1.8,
      bottomHeight: 0.3,
      topLength: 0.45,
      topWidth: 0.45,
      trapezoidalHeight: 0.45,

      stepCount: 12,
      riser: 150,       // mm
      tread: 250,       // mm
      stairWidth: 1.2,  // m
      waistThickness: 125, // mm

      directVolume: 10,
      directUnit: 'm3'
    };
  });

  // Selected Concrete Grade
  const [grade, setGrade] = useState<ConcreteGrade>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved).grade || 'M20';
    } catch (e) {}
    return 'M20';
  });

  const [customMix, setCustomMix] = useState<{ cement: number; sand: number; aggregate: number }>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && JSON.parse(saved).customMix) return JSON.parse(saved).customMix;
    } catch (e) {}
    return { cement: 1, sand: 1.5, aggregate: 3 };
  });

  // Site constants
  const [waterCementRatio, setWaterCementRatio] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && JSON.parse(saved).waterCementRatio !== undefined) return JSON.parse(saved).waterCementRatio;
    } catch (e) {}
    return 0.45;
  });

  const [wastagePercent, setWastagePercent] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && JSON.parse(saved).wastagePercent !== undefined) return JSON.parse(saved).wastagePercent;
    } catch (e) {}
    return 5;
  });

  const [includeSteel, setIncludeSteel] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && JSON.parse(saved).includeSteel !== undefined) return JSON.parse(saved).includeSteel;
    } catch (e) {}
    return true;
  });

  const [steelPercent, setSteelPercent] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && JSON.parse(saved).steelPercent !== undefined) return JSON.parse(saved).steelPercent;
    } catch (e) {}
    return 1.0;
  });

  // Material Market Rates
  const [rates, setRates] = useState<MaterialRates>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && JSON.parse(saved).rates) return JSON.parse(saved).rates;
    } catch (e) {}
    return {
      currency: 'INR',
      currencySymbol: '₹',
      cementBagPrice: 380,    // ₹380 per bag
      sandPricePerCft: 55,     // ₹55 per CFT
      aggregatePricePerCft: 45,// ₹45 per CFT
      waterPricePerLiter: 0.20,// ₹0.20 per Liter
      steelPricePerKg: 68,     // ₹68 per KG
      laborRatePerCft: 25      // ₹25 per CFT
    };
  });

  // Save state to localStorage automatically on changes
  useEffect(() => {
    try {
      const stateToSave = {
        unitSystem,
        currency,
        structure,
        inputs,
        grade,
        customMix,
        waterCementRatio,
        wastagePercent,
        includeSteel,
        steelPercent,
        rates
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch (e) {}
  }, [
    unitSystem,
    currency,
    structure,
    inputs,
    grade,
    customMix,
    waterCementRatio,
    wastagePercent,
    includeSteel,
    steelPercent,
    rates
  ]);

  // Handle Unit System switch with intelligent unit conversion
  const handleSetUnitSystem = (newSystem: UnitSystem) => {
    if (newSystem === unitSystem) return;

    setInputs(prev => {
      const isToImperial = newSystem === 'imperial';
      const mToFt = 3.28084;
      const ftToM = 1 / mToFt;
      const mToIn = 39.3701;
      const inToM = 1 / mToIn;
      const mmToIn = 1 / 25.4;
      const inToMm = 25.4;
      const m3ToCft = 35.3147;
      const cftToM3 = 1 / m3ToCft;

      if (isToImperial) {
        // Metric -> Imperial
        return {
          ...prev,
          length: Number((prev.length * mToFt).toFixed(2)),
          width: Number((prev.width * mToFt).toFixed(2)),
          thickness: Number((prev.thickness * mToIn).toFixed(2)),
          diameter: Number((prev.diameter * mToIn).toFixed(2)),
          height: Number((prev.height * mToFt).toFixed(2)),
          bottomLength: Number((prev.bottomLength * mToFt).toFixed(2)),
          bottomWidth: Number((prev.bottomWidth * mToFt).toFixed(2)),
          bottomHeight: Number((prev.bottomHeight * mToFt).toFixed(2)),
          topLength: Number((prev.topLength * mToFt).toFixed(2)),
          topWidth: Number((prev.topWidth * mToFt).toFixed(2)),
          trapezoidalHeight: Number((prev.trapezoidalHeight * mToFt).toFixed(2)),
          riser: Number((prev.riser * mmToIn).toFixed(2)),
          tread: Number((prev.tread * mmToIn).toFixed(2)),
          stairWidth: Number((prev.stairWidth * mToFt).toFixed(2)),
          waistThickness: Number((prev.waistThickness * mmToIn).toFixed(2)),
          directVolume: prev.directUnit === 'm3' ? Number((prev.directVolume * m3ToCft).toFixed(2)) : prev.directVolume,
          directUnit: prev.directUnit === 'm3' ? 'cft' : prev.directUnit
        };
      } else {
        // Imperial -> Metric
        return {
          ...prev,
          length: Number((prev.length * ftToM).toFixed(2)),
          width: Number((prev.width * ftToM).toFixed(2)),
          thickness: Number((prev.thickness * inToM).toFixed(3)),
          diameter: Number((prev.diameter * inToM).toFixed(3)),
          height: Number((prev.height * ftToM).toFixed(2)),
          bottomLength: Number((prev.bottomLength * ftToM).toFixed(2)),
          bottomWidth: Number((prev.bottomWidth * ftToM).toFixed(2)),
          bottomHeight: Number((prev.bottomHeight * ftToM).toFixed(2)),
          topLength: Number((prev.topLength * ftToM).toFixed(2)),
          topWidth: Number((prev.topWidth * ftToM).toFixed(2)),
          trapezoidalHeight: Number((prev.trapezoidalHeight * ftToM).toFixed(2)),
          riser: Number((prev.riser * inToMm).toFixed(1)),
          tread: Number((prev.tread * inToMm).toFixed(1)),
          stairWidth: Number((prev.stairWidth * ftToM).toFixed(2)),
          waistThickness: Number((prev.waistThickness * inToMm).toFixed(1)),
          directVolume: prev.directUnit === 'cft' ? Number((prev.directVolume * cftToM3).toFixed(2)) : prev.directVolume,
          directUnit: prev.directUnit === 'cft' ? 'm3' : prev.directUnit
        };
      }
    });

    setUnitSystemState(newSystem);
  };

  // Update rate symbol when currency changes
  const handleCurrencyChange = (newCurr: string) => {
    setCurrency(newCurr);
    setRates(prev => ({
      ...prev,
      currencySymbol: newCurr,
      ...(newCurr === '$' ? {
        cementBagPrice: 10,
        sandPricePerCft: 1.5,
        aggregatePricePerCft: 1.2,
        waterPricePerLiter: 0.01,
        steelPricePerKg: 1.1,
        laborRatePerCft: 0.8
      } : {})
    }));
  };

  // Calculate results dynamically
  const calculationResult = useMemo(() => {
    return calculateConcreteMaterials(
      structure,
      inputs,
      unitSystem,
      grade,
      customMix,
      waterCementRatio,
      wastagePercent,
      rates,
      includeSteel,
      steelPercent
    );
  }, [
    structure,
    inputs,
    unitSystem,
    grade,
    customMix,
    waterCementRatio,
    wastagePercent,
    rates,
    includeSteel,
    steelPercent
  ]);

  const handleResetDefaults = () => {
    setInputs({
      length: unitSystem === 'metric' ? 10 : 30,
      width: unitSystem === 'metric' ? 6 : 20,
      thickness: unitSystem === 'metric' ? 0.125 : 5,
      quantity: 1,
      diameter: unitSystem === 'metric' ? 0.45 : 18,
      height: unitSystem === 'metric' ? 3.2 : 10.5,
      bottomLength: 1.8,
      bottomWidth: 1.8,
      bottomHeight: 0.3,
      topLength: 0.45,
      topWidth: 0.45,
      trapezoidalHeight: 0.45,
      stepCount: 12,
      riser: unitSystem === 'metric' ? 150 : 6,
      tread: unitSystem === 'metric' ? 250 : 10,
      stairWidth: unitSystem === 'metric' ? 1.2 : 4,
      waistThickness: unitSystem === 'metric' ? 125 : 5,
      directVolume: unitSystem === 'metric' ? 10 : 350,
      directUnit: unitSystem === 'metric' ? 'm3' : 'cft'
    });
    setGrade('M20');
    setWaterCementRatio(0.45);
    setWastagePercent(5);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-800 flex flex-col font-sans">
      {/* Header Navbar */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        unitSystem={unitSystem}
        setUnitSystem={handleSetUnitSystem}
        currency={currency}
        setCurrency={handleCurrencyChange}
        onPrint={handlePrint}
      />

      {/* Main App Body */}
      <main className="mx-auto max-w-7xl flex-1 px-4 py-6 w-full space-y-6">
        {/* Top Google AdSense Banner */}
        <AdUnit slot="9287959002" label="Advertisement" />

        {/* TAB 1: CALCULATOR & RESULTS VIEW */}
        {activeTab === 'calculator' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Column: Form Inputs */}
            <div className="lg:col-span-6 space-y-6">
              <CalculatorForm
                structure={structure}
                setStructure={setStructure}
                unitSystem={unitSystem}
                setUnitSystem={handleSetUnitSystem}
                inputs={inputs}
                setInputs={setInputs}
                grade={grade}
                setGrade={setGrade}
                customMix={customMix}
                setCustomMix={setCustomMix}
                waterCementRatio={waterCementRatio}
                setWaterCementRatio={setWaterCementRatio}
                wastagePercent={wastagePercent}
                setWastagePercent={setWastagePercent}
                rates={rates}
                setRates={setRates}
                includeSteel={includeSteel}
                setIncludeSteel={setIncludeSteel}
                steelPercent={steelPercent}
                setSteelPercent={setSteelPercent}
                onReset={handleResetDefaults}
              />
            </div>

            {/* Right Column: Instant Results & Breakdown */}
            <div className="lg:col-span-6 space-y-6">
              <ResultsDisplay
                result={calculationResult}
                rates={rates}
                onPrint={handlePrint}
              />
            </div>
          </div>
        )}

        {/* TAB 2: DETAILED FORMULAS & CALCULATION GUIDE */}
        {activeTab === 'guide' && (
          <DetailedCalculationGuide
            result={calculationResult}
            rates={rates}
          />
        )}

        {/* TAB 3 & 4: ARTICLES, GRADES & ADVANTAGES/DISADVANTAGES */}
        {(activeTab === 'grades' || activeTab === 'proscons') && (
          <CivilEngineeringArticles />
        )}

        {/* Middle AdSense Banner */}
        <AdUnit slot="9287959002" label="Advertisement" />

        {/* Embedded SEO Rich Content Articles below calculator for continuous search ranking */}
        {activeTab === 'calculator' && (
          <div className="pt-6 border-t border-slate-200">
            <CivilEngineeringArticles />
          </div>
        )}
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}

