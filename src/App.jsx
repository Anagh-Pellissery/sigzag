import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Convolution from './pages/Convolution';
import Fourier from './pages/Fourier';
import FourierSeries from './pages/FourierSeries';
import Laplace from './pages/Laplace';
import ZTransform from './pages/ZTransform';
import CommunicationHome from './pages/CommunicationHome';
import CommunicationLab from './pages/CommunicationLab';
import Playground from './pages/Playground';
import AntennaHome from './pages/AntennaHome';
import AntennaLab from './pages/AntennaLab';
import NotFound from './pages/NotFound';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="convolution" element={<Convolution />} />
        <Route path="fourier" element={<Fourier />} />
        <Route path="fourier-series" element={<FourierSeries />} />
        <Route path="laplace" element={<Laplace />} />
        <Route path="ztransform" element={<ZTransform />} />
        <Route path="communication" element={<CommunicationHome />} />
        <Route path="communication/lab" element={<CommunicationLab />} />
        <Route path="antenna" element={<AntennaHome />} />
        <Route path="antenna/lab" element={<AntennaLab />} />
        <Route path="playground" element={<Playground />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default App;
