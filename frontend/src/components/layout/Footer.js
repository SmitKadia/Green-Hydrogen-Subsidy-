import React from 'react';
import { Link } from 'react-router-dom';
import { 
  CreditCard, 
  Mail, 
  Phone, 
  MapPin, 
  Facebook, 
  Twitter, 
  Linkedin, 
  Instagram,
  Shield,
  FileText,
  Users,
  Building2
} from 'lucide-react';

function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-900 text-white">
      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          
          {/* Company Info */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <div className="h-8 w-8 bg-primary-600 rounded-lg flex items-center justify-center">
                <CreditCard className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold">SubsidyPay</span>
            </div>
            <p className="text-gray-300 text-sm leading-relaxed">
              Empowering renewable energy adoption through streamlined subsidy management and government certification systems.
            </p>
            <div className="flex space-x-4">
              <a href="#" className="text-gray-400 hover:text-white transition-colors duration-200">
                <Facebook className="h-5 w-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-white transition-colors duration-200">
                <Twitter className="h-5 w-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-white transition-colors duration-200">
                <Linkedin className="h-5 w-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-white transition-colors duration-200">
                <Instagram className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/dashboard" className="text-gray-300 hover:text-white transition-colors duration-200 text-sm flex items-center">
                  <Users className="h-4 w-4 mr-2" />
                  Dashboard
                </Link>
              </li>
              <li>
                <Link to="/subsidy" className="text-gray-300 hover:text-white transition-colors duration-200 text-sm flex items-center">
                  <FileText className="h-4 w-4 mr-2" />
                  Apply Subsidy
                </Link>
              </li>
              <li>
                <Link to="/certificates" className="text-gray-300 hover:text-white transition-colors duration-200 text-sm flex items-center">
                  <Shield className="h-4 w-4 mr-2" />
                  Certificates
                </Link>
              </li>
              <li>
                <Link to="/government" className="text-gray-300 hover:text-white transition-colors duration-200 text-sm flex items-center">
                  <Building2 className="h-4 w-4 mr-2" />
                  Government Panel
                </Link>
              </li>
            </ul>
          </div>

          {/* Services */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white">Our Services</h3>
            <ul className="space-y-2">
              <li className="text-gray-300 hover:text-white transition-colors duration-200 text-sm cursor-pointer">
                Hydrogen Plant Subsidies
              </li>
              <li className="text-gray-300 hover:text-white transition-colors duration-200 text-sm cursor-pointer">
                Solar Energy Projects
              </li>
              <li className="text-gray-300 hover:text-white transition-colors duration-200 text-sm cursor-pointer">
                EV Charging Infrastructure
              </li>
              <li className="text-gray-300 hover:text-white transition-colors duration-200 text-sm cursor-pointer">
                Waste to Energy Solutions
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white">Contact Us</h3>
            <div className="space-y-3">
              <div className="flex items-center text-gray-300 text-sm">
                <MapPin className="h-4 w-4 mr-2 text-primary-400" />
                <span>123 Green Energy Park, New Delhi, India</span>
              </div>
              <div className="flex items-center text-gray-300 text-sm">
                <Phone className="h-4 w-4 mr-2 text-primary-400" />
                <span>+91-11-2345-6789</span>
              </div>
              <div className="flex items-center text-gray-300 text-sm">
                <Mail className="h-4 w-4 mr-2 text-primary-400" />
                <span>support@subsidypay.gov.in</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-gray-800 mt-8 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <div className="text-gray-400 text-sm">
              © {currentYear} SubsidyPay. All rights reserved. | Government of India Initiative
            </div>
            <div className="flex space-x-6 text-sm">
              <a href="#" className="text-gray-400 hover:text-white transition-colors duration-200">
                Privacy Policy
              </a>
              <a href="#" className="text-gray-400 hover:text-white transition-colors duration-200">
                Terms of Service
              </a>
              <a href="#" className="text-gray-400 hover:text-white transition-colors duration-200">
                Cookie Policy
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
