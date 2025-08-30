import React from 'react';
import { Link } from 'react-router-dom';

function SubsidySelection() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold text-center mb-8">Choose Your Subsidy</h1>
      
      {/* General Application Option */}
      <div className="text-center mb-8">
        <Link 
          to="/subsidy/apply"
          className="inline-block bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-1"
        >
          🚀 Apply for Any Subsidy Type
        </Link>
        <p className="text-gray-600 mt-2">Use our unified application form for any subsidy type</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
         {/* Hydrogen Plant */}
         <div className="border-2 border-green-200 rounded-lg p-6 bg-green-50">
           <h2 className="text-2xl font-bold text-green-800 mb-4">Hydrogen Plant Subsidy</h2>
           <p className="text-green-700 mb-4">Maximum: ₹10,00,000</p>
           
           <div className="mb-4">
             <h3 className="font-semibold text-green-800 mb-2">Description:</h3>
             <p className="text-green-700 text-sm mb-3">
               Government subsidy for legal hydrogen plants with enhanced green energy bonuses. 
               Supports various hydrogen production technologies including electrolysis, steam methane reforming, 
               and biomass gasification.
             </p>
             
             <h4 className="font-medium text-green-800 mb-2">Key Benefits:</h4>
             <ul className="text-green-700 text-sm space-y-1 mb-3">
               <li>• Base: ₹50,000 per 100 kg/day capacity</li>
               <li>• R&D projects: +60% bonus</li>
               <li>• Green production: +50% bonus</li>
               <li>• Renewable energy source: +20% bonus</li>
             </ul>
             
             <h4 className="font-medium text-green-800 mb-2">Requirements:</h4>
             <ul className="text-green-700 text-sm space-y-1 mb-3">
               <li>• Minimum plant capacity: 100 kg/day</li>
               <li>• Installation within last 2 years</li>
               <li>• Environmental & safety certifications</li>
               <li>• Legal clearances required</li>
             </ul>
           </div>
           
           <Link 
             to="/subsidy/hydrogen-plant"
             className="inline-block bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700"
           >
             Apply Now
           </Link>
         </div>

         {/* Solar Energy */}
         <div className="border-2 border-yellow-200 rounded-lg p-6 bg-yellow-50">
           <h2 className="text-2xl font-bold text-yellow-800 mb-4">Solar Energy Subsidy</h2>
           <p className="text-yellow-700 mb-4">Maximum: ₹5,00,000</p>
           
           <div className="mb-4">
             <h3 className="font-semibold text-yellow-800 mb-2">Description:</h3>
             <p className="text-yellow-700 text-sm mb-3">
               Comprehensive subsidy for solar power projects including rooftop installations, 
               ground-mounted systems, solar water pumping, street lighting, and mini-grid solutions.
             </p>
             
             <h4 className="font-medium text-yellow-800 mb-2">Key Benefits:</h4>
             <ul className="text-yellow-700 text-sm space-y-1 mb-3">
               <li>• Base: ₹30,000 per kW capacity</li>
               <li>• Mini Grid systems: +50% bonus</li>
               <li>• Street Lighting: +40% bonus</li>
               <li>• Water Pumping: +30% bonus</li>
             </ul>
             
             <h4 className="font-medium text-yellow-800 mb-2">Requirements:</h4>
             <ul className="text-yellow-700 text-sm space-y-1 mb-3">
               <li>• Minimum system capacity: 1 kW</li>
               <li>• Installation within last 2 years</li>
               <li>• Technical specifications required</li>
               <li>• Legal clearances mandatory</li>
             </ul>
           </div>
           
           <Link 
             to="/subsidy/solar-energy"
             className="inline-block bg-yellow-600 text-white px-6 py-3 rounded-lg hover:bg-yellow-700"
           >
             Apply Now
           </Link>
         </div>

         {/* EV Charging */}
         <div className="border-2 border-blue-200 rounded-lg p-6 bg-blue-50">
           <h2 className="text-2xl font-bold text-blue-800 mb-4">EV Charging Infrastructure</h2>
           <p className="text-blue-700 mb-4">Maximum: ₹3,00,000</p>
           
           <div className="mb-4">
             <h3 className="font-semibold text-blue-800 mb-2">Description:</h3>
             <p className="text-blue-700 text-sm mb-3">
               Subsidy for electric vehicle charging stations with location-based bonuses. 
               Supports various charger types from slow to ultra-fast charging solutions.
             </p>
             
             <h4 className="font-medium text-blue-800 mb-2">Key Benefits:</h4>
             <ul className="text-blue-700 text-sm space-y-1 mb-3">
               <li>• Base: ₹25,000 per kW power rating</li>
               <li>• Ultra-Fast Chargers: +100% bonus</li>
               <li>• Fast Chargers: +50% bonus</li>
               <li>• Highway locations: +40% bonus</li>
             </ul>
             
             <h4 className="font-medium text-blue-800 mb-2">Requirements:</h4>
             <ul className="text-blue-700 text-sm space-y-1 mb-3">
               <li>• Minimum power rating: 3 kW</li>
               <li>• Installation within last 2 years</li>
               <li>• Location type specification</li>
               <li>• Legal clearances required</li>
             </ul>
           </div>
           
           <Link 
             to="/subsidy/ev-charging"
             className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700"
           >
             Apply Now
           </Link>
         </div>

         {/* Waste to Energy */}
         <div className="border-2 border-purple-200 rounded-lg p-6 bg-purple-50">
           <h2 className="text-2xl font-bold text-purple-800 mb-4">Waste to Energy</h2>
           <p className="text-purple-700 mb-4">Maximum: ₹8,00,000</p>
           
           <div className="mb-4">
             <h3 className="font-semibold text-purple-800 mb-2">Description:</h3>
             <p className="text-purple-700 text-sm mb-3">
               Subsidy for waste processing plants that convert various waste types into clean energy. 
               Supports advanced technologies like plasma arc, pyrolysis, and anaerobic digestion.
             </p>
             
             <h4 className="font-medium text-purple-800 mb-2">Key Benefits:</h4>
             <ul className="text-purple-700 text-sm space-y-1 mb-3">
               <li>• Base: ₹40,000 per ton/day capacity</li>
               <li>• Plasma Arc technology: +60% bonus</li>
               <li>• Pyrolysis technology: +50% bonus</li>
               <li>• Biomedical waste: +40% bonus</li>
             </ul>
             
             <h4 className="font-medium text-purple-800 mb-2">Requirements:</h4>
             <ul className="text-purple-700 text-sm space-y-1 mb-3">
               <li>• Minimum processing: 5 tons/day</li>
               <li>• Installation within last 3 years</li>
               <li>• Environmental impact assessment</li>
               <li>• Legal clearances mandatory</li>
             </ul>
           </div>
           
           <Link 
             to="/subsidy/waste-to-energy"
             className="inline-block bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700"
           >
             Apply Now
           </Link>
         </div>
       </div>
    </div>
  );
}

export default SubsidySelection;
